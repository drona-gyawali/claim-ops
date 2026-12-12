#!/usr/bin/env bash
#
# One-command Docker workflow for Athon Billing.
#
#   ./run.sh app          production build + PostgreSQL + migrations (not seeded)
#   ./run.sh -dev app     hot-reload dev server + PostgreSQL + seeded demo data
#   ./run.sh logs [svc]   follow logs (optionally for one service)
#   ./run.sh close        stop and remove containers, keep the database volume
#   ./run.sh delete       remove containers and ALL volumes (database is erased)
#
# Flags: -dev / --dev, -y / --yes, -h / --help

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

PROJECT="athon-billing"

usage() {
  cat <<'EOF'
Usage:
  ./run.sh app            Run the production build in Docker (database not seeded)
  ./run.sh -dev app       Run the hot-reload dev server with seeded demo data
  ./run.sh logs [svc]     Follow logs (all services, or one: app, postgres, app-dev)
  ./run.sh close          Stop everything but keep database data
  ./run.sh delete [-y]    Stop everything and delete the database + all volumes

Flags:
  -dev, --dev             Development mode (only affects "app")
  -y, --yes               Skip the confirmation prompt for "delete"
  -h, --help              Show this help

Environment:
  APP_PORT                Host port for the app (default 3000)
  NEXT_PUBLIC_APP_URL     Public URL used in the UI (default http://localhost:$APP_PORT)
  SEED_RESET=1            Reset existing claims when using -dev
  GOOGLE_AI_API_KEY, GROQ_AI_API_KEY, OPENROUTER_API_KEY, etc.
                          Read from .env and .env.local when present

PostgreSQL is internal to the Compose network. To expose it on localhost:
  docker compose -f docker-compose.yml -f docker-compose.db-port.yml up -d postgres
EOF
}

die() {
  echo "Error: $*" >&2
  exit 1
}

# Docker + Compose detection ---------------------------------------------------
command -v docker >/dev/null 2>&1 || die "Docker is not installed. Install Docker Desktop or Docker Engine first."
docker info >/dev/null 2>&1 || die "Docker is not running. Start Docker Desktop (or the Docker daemon) and try again."

if docker compose version >/dev/null 2>&1; then
  COMPOSE_BIN=(docker compose)
else
  die "Docker Compose v2 is required (the 'docker compose' plugin). Update Docker Desktop or install the plugin."
fi

# Pass local env files to Compose for interpolation (AI keys, DB password,
# etc.). Shell variables still take precedence. No shell sourcing.
ENV_FILE_ARGS=()
if [ -f .env ]; then
  ENV_FILE_ARGS+=(--env-file .env)
fi
if [ -f .env.local ]; then
  ENV_FILE_ARGS+=(--env-file .env.local)
fi

# Always enable both optional profiles so any command can see every service.
if [ "${#ENV_FILE_ARGS[@]}" -gt 0 ]; then
  COMPOSE=("${COMPOSE_BIN[@]}" --project-name "$PROJECT" "${ENV_FILE_ARGS[@]}" --profile dev --profile tools)
else
  COMPOSE=("${COMPOSE_BIN[@]}" --project-name "$PROJECT" --profile dev --profile tools)
fi

dc() {
  "${COMPOSE[@]}" "$@"
}

# Load simple KEY=value entries from .env / .env.local for ports and seed flags.
# Everything else (AI keys, Postgres password) is passed straight to Compose
# with --env-file, so no shell sourcing is involved.
read_env_value() {
  local key="$1"
  local file line value result=""
  for file in .env .env.local; do
    [ -f "$file" ] || continue
    line="$(grep -E "^[[:space:]]*(export[[:space:]]+)?${key}[[:space:]]*=" "$file" | tail -n 1 || true)"
    [ -n "$line" ] || continue
    value="${line#*=}"
    value="${value#"${value%%[![:space:]]*}"}"
    value="${value%"${value##*[![:space:]]}"}"
    case "$value" in
      \"*\") value="${value#\"}"; value="${value%\"}" ;;
      \'*\') value="${value#\'}"; value="${value%\'}" ;;
    esac
    result="$value"
  done
  printf '%s' "$result"
}

APP_PORT="${APP_PORT:-$(read_env_value APP_PORT)}"
APP_PORT="${APP_PORT:-3000}"
SEED_RESET="${SEED_RESET:-$(read_env_value SEED_RESET)}"
NEXT_PUBLIC_APP_URL="${NEXT_PUBLIC_APP_URL:-http://localhost:${APP_PORT}}"
export APP_PORT NEXT_PUBLIC_APP_URL SEED_RESET

# Wait for a service healthcheck to report healthy.
wait_for_healthy() {
  local service="$1"
  local timeout="${2:-180}"
  local elapsed=0
  local cid status

  while [ "$elapsed" -lt "$timeout" ]; do
    cid="$(dc ps -q "$service" 2>/dev/null | head -n 1 || true)"
    if [ -n "$cid" ]; then
      status="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$cid" 2>/dev/null || true)"
      case "$status" in
        healthy) return 0 ;;
        unhealthy|exited|dead) return 1 ;;
      esac
    fi
    sleep 2
    elapsed=$((elapsed + 2))
  done
  return 1
}

start_postgres() {
  echo "Starting PostgreSQL..."
  if ! dc up -d postgres; then
    die "Could not start PostgreSQL."
  fi
  if ! wait_for_healthy postgres 90; then
    dc logs --tail=50 postgres || true
    die "PostgreSQL did not become healthy."
  fi
}

run_migrations() {
  echo "Applying database migrations..."
  dc run --rm --no-deps migrate
  echo
}

reseed_if_requested() {
  if [ "${SEED_RESET:-0}" = "1" ]; then
    echo "Seeding demo data (resetting existing claims)..."
  else
    echo "Seeding demo data (skipped automatically if claims already exist; set SEED_RESET=1 to reset)..."
  fi
  dc run --rm --no-deps seed
}

stop_other_app() {
  # Free the app port if the other mode is still running.
  dc rm -sf app app-dev >/dev/null 2>&1 || true
}

start_app() {
  local dev="$1"

  if [ "$dev" = "1" ]; then
    echo "Building development image..."
    dc build migrate
    start_postgres
    run_migrations
    reseed_if_requested
    stop_other_app
    echo "Starting development server..."
    if ! dc up -d --no-deps app-dev; then
      die "Could not start the development server. Is port ${APP_PORT} already in use? Try APP_PORT=4000 ./run.sh -dev app"
    fi
    if ! wait_for_healthy app-dev 360; then
      dc logs --tail=80 app-dev || true
      die "The development server did not become healthy."
    fi
    echo
    echo "Athon Billing (development) is running at ${NEXT_PUBLIC_APP_URL}"
  else
    echo "Building production images..."
    dc build migrate app
    start_postgres
    run_migrations
    stop_other_app
    echo "Starting production server..."
    if ! dc up -d --no-deps app; then
      die "Could not start the production server. Is port ${APP_PORT} already in use? Try APP_PORT=4000 ./run.sh app"
    fi
    if ! wait_for_healthy app 150; then
      dc logs --tail=80 app || true
      die "The production server did not become healthy."
    fi
    echo
    echo "Athon Billing (production) is running at ${NEXT_PUBLIC_APP_URL}"
    echo "Production mode does not add demo data; existing database rows are unchanged."
  fi

  echo "Dashboard: ${NEXT_PUBLIC_APP_URL}/dashboard"
  echo "Logs:      ./run.sh logs"
  echo "Stop:      ./run.sh close"
}

# Argument parsing -------------------------------------------------------------
DEV=0
FORCE=0
POSITIONAL=()

for arg in "$@"; do
  case "$arg" in
    -dev|--dev) DEV=1 ;;
    -y|--yes) FORCE=1 ;;
    -h|--help|help) usage; exit 0 ;;
    -*) die "Unknown flag: $arg (see ./run.sh --help)" ;;
    *) POSITIONAL+=("$arg") ;;
  esac
done

if [ "${#POSITIONAL[@]}" -eq 0 ]; then
  usage
  exit 1
fi

COMMAND="${POSITIONAL[0]}"

case "$COMMAND" in
  app)
    start_app "$DEV"
    ;;
  logs)
    if [ "${#POSITIONAL[@]}" -gt 1 ]; then
      dc logs --tail=200 -f "${POSITIONAL[@]:1}"
    else
      dc logs --tail=200 -f
    fi
    ;;
  close)
    echo "Stopping Athon Billing (database data is kept)..."
    dc down --remove-orphans
    echo "Everything is stopped. Run ./run.sh app to start it again."
    ;;
  delete)
    if [ "$FORCE" -ne 1 ]; then
      if [ -t 0 ]; then
        printf 'This deletes ALL Athon Billing containers and volumes, including the database. Continue? [y/N] '
        read -r REPLY
        case "$REPLY" in
          y|Y|yes|YES) ;;
          *) echo "Aborted."; exit 0 ;;
        esac
      else
        die "Refusing to delete volumes without confirmation. Re-run with: ./run.sh delete -y"
      fi
    fi
    echo "Deleting containers, networks, and volumes..."
    dc down --volumes --remove-orphans || true
    # Belt and braces in case the project was already partially removed.
    docker volume rm -f \
      "${PROJECT}_athon_pgdata" \
      "${PROJECT}_athon_node_modules" \
      "${PROJECT}_athon_next_cache" >/dev/null 2>&1 || true
    echo "All containers and volumes have been deleted."
    ;;
  *)
    die "Unknown command: $COMMAND (see ./run.sh --help)"
    ;;
esac

import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export function badRequest(message: string, details?: unknown): HttpError {
  return new HttpError(400, message, details);
}

export function notFound(message = "Not found"): HttpError {
  return new HttpError(404, message);
}

export function conflict(message: string, details?: unknown): HttpError {
  return new HttpError(409, message, details);
}

export function apiError(error: unknown): NextResponse {
  if (error instanceof HttpError) {
    return NextResponse.json(
      { error: error.message, details: error.details ?? undefined },
      { status: error.status },
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: "Validation failed", details: error.flatten() },
      { status: 400 },
    );
  }

  console.error("Unhandled API error", error);
  return NextResponse.json(
    { error: "Internal server error" },
    { status: 500 },
  );
}

/** Read a JSON body, treating an empty body as `{}`. */
export async function readJson(request: Request): Promise<unknown> {
  const text = await request.text();
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw badRequest("Request body must be valid JSON");
  }
}

/** Convert empty query-string values to undefined before Zod validation. */
export function searchParamsObject(url: string): Record<string, string> {
  const params = new URL(url).searchParams;
  const entries: Record<string, string> = {};
  for (const [key, value] of params.entries()) {
    if (value !== "") entries[key] = value;
  }
  return entries;
}

export function requestActor(request: Request): string {
  const actor = request.headers.get("x-user-name")?.trim();
  return actor ? actor.slice(0, 100) : "system";
}

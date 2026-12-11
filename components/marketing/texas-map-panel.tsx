"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, MapPin, Pause, Play } from "lucide-react";
import { INSURANCE_RULES } from "@/lib/insurance/rules";
import type { Insurer } from "@/lib/domain";
import { cn } from "@/lib/utils";

const TEXAS_PATH =
  "M227.3 76.7 L303.6 76.7 L303.6 158.3 L306.8 157.8 L316.2 165.9 L321.3 164.5 L334.7 164.9 L337.7 173 L346.2 172.5 L355.4 176.2 L363.7 175.8 L367.2 179.2 L372.5 175.3 L380.6 177.2 L384 181.8 L390 182.5 L393.2 188.2 L400.6 182.7 L410.5 185.9 L414.2 189.4 L419 187.8 L422.5 193.1 L433.1 183.6 L436.1 188.4 L445.3 188.4 L454.1 191.4 L457.3 195.1 L465.6 188.7 L474.6 186.6 L478.7 188.9 L488.6 184.8 L491 187.1 L501.8 187.3 L504.6 183.6 L515.4 187.8 L519.5 192.6 L535.7 197.2 L540 201.1 L548.3 199 L554.3 200.9 L554.3 223.3 L554.3 266.3 L563.6 275.6 L563.8 284.8 L575.3 301.8 L576 310.8 L571.6 321.7 L567.5 326 L568.9 331.8 L565.9 336.2 L569.1 344.3 L559.2 359.2 L562.9 363.4 L555.9 363.6 L534.1 369.4 L526.2 366.1 L524.8 359.2 L519.3 364.1 L515.4 362.9 L513.3 368.9 L517.7 371.4 L518.4 379.3 L510.5 387.6 L497.9 398 L472.5 409 L470 407.2 L462.4 409.9 L462.1 407.4 L451.8 409.2 L446.9 403.9 L443.9 405.1 L455 415.9 L446.9 419.4 L439.3 417.3 L438.2 424.9 L428.7 432.8 L419 447.3 L412.8 462.5 L408.2 461.3 L407.1 466.9 L411.9 465.5 L409.6 476.5 L406.4 477 L406.1 483.2 L410.1 486.7 L411.2 499.4 L415.8 503.7 L417 511.8 L420.7 519 L407.7 523.3 L402.4 517.8 L392.5 515.7 L379.4 516.2 L368.1 509.3 L359.6 508.6 L353.1 503.1 L344.4 501.2 L338.4 495.9 L334.5 483.2 L326.9 475.6 L327.8 469.2 L324.3 462.3 L325.5 456.3 L320.2 449.6 L315.8 448.9 L308.6 442.9 L306.3 435.3 L300.1 428.4 L291.1 422.6 L286.7 409.9 L282.6 406.5 L277.1 396.3 L275.2 388 L269.9 382.1 L260.9 376.7 L258.9 373.1 L250.6 369.8 L244.1 360.6 L225.7 358.5 L214.6 359 L205.2 355.8 L203.1 360.2 L192.9 361.5 L185.3 370.3 L180.7 384.4 L178.2 384.6 L172.4 392.9 L165.5 393.1 L155.1 386.7 L129.1 376.3 L124 370.8 L113.9 365.5 L106.7 353.5 L106.3 342.6 L99.1 333.9 L97.5 326.3 L92.9 321.4 L76.5 314.3 L67.8 304.6 L60.6 301.2 L53 292.9 L42.4 288.5 L35.1 277.4 L28.8 275.1 L24 270.3 L25.2 266.1 L174.5 266.1 L174.5 223.9 L175.4 181.3 L175.7 76.7 L177.3 76.7 Z";

interface Marker {
  id: string;
  city: string;
  x: number;
  y: number;
  insurer: Insurer;
  labelSide: "left" | "right";
}

const MARKERS: Marker[] = [
  { id: "el-paso", city: "El Paso", x: 30.7, y: 276.2, insurer: "MEDICARE", labelSide: "right" },
  { id: "amarillo", city: "Amarillo", x: 226.5, y: 130.5, insurer: "UNITEDHEALTHCARE", labelSide: "right" },
  { id: "dallas", city: "Dallas–Fort Worth", x: 438.4, y: 233.4, insurer: "TX_MEDICAID_SUPERIOR", labelSide: "right" },
  { id: "austin", city: "Austin", x: 398.6, y: 339, insurer: "TX_MEDICAID_TMHP", labelSide: "right" },
  { id: "san-antonio", city: "San Antonio", x: 367, y: 374.5, insurer: "TX_MEDICAID_BCBSTX", labelSide: "left" },
  { id: "houston", city: "Houston", x: 498.5, y: 360.4, insurer: "TX_MEDICAID_MOLINA", labelSide: "left" },
];

const TOUR_ORDER = [
  "austin",
  "san-antonio",
  "houston",
  "dallas",
  "amarillo",
  "el-paso",
];

const CURSOR_MOVE_MS = 500;
const TOUR_INTERVAL_MS = 2400;
const FIRST_MOVE_MS = 1600;
const MAP_VIEW = { x: 12, y: 54, width: 576, height: 500 };
const MAP_VIEWBOX = `${MAP_VIEW.x} ${MAP_VIEW.y} ${MAP_VIEW.width} ${MAP_VIEW.height}`;

function shortPayer(label: string) {
  return label
    .replace(" (TX Medicaid MCO)", "")
    .replace(" (Medicaid MCO)", "")
    .replace(" (Medicaid)", "")
    .replace(" (Commercial PPO)", "");
}

export function TexasMapPanel() {
  const [selectedId, setSelectedId] = useState("austin");
  const [cursorId, setCursorId] = useState("austin");
  const [clickSeq, setClickSeq] = useState(0);
  const [autoPlaying, setAutoPlaying] = useState(true);
  const [interactionPaused, setInteractionPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const selectedRef = useRef(selectedId);

  const selected = MARKERS.find((marker) => marker.id === selectedId) ?? MARKERS[3];
  const rule = INSURANCE_RULES[selected.insurer];
  const cursor = MARKERS.find((marker) => marker.id === cursorId) ?? selected;

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduceMotion(query.matches);
      if (query.matches) setAutoPlaying(false);
    };
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!autoPlaying || interactionPaused || reduceMotion) return;

    let stepTimer: number | undefined;
    let clickTimer: number | undefined;
    let cancelled = false;

    setCursorId(selectedRef.current);

    const moveToNext = () => {
      const index = TOUR_ORDER.findIndex((id) => id === selectedRef.current);
      const nextId = TOUR_ORDER[(index + 1) % TOUR_ORDER.length];
      setCursorId(nextId);

      clickTimer = window.setTimeout(() => {
        if (cancelled) return;
        selectedRef.current = nextId;
        setSelectedId(nextId);
        setClickSeq((seq) => seq + 1);
        stepTimer = window.setTimeout(
          moveToNext,
          TOUR_INTERVAL_MS - CURSOR_MOVE_MS,
        );
      }, CURSOR_MOVE_MS);
    };

    stepTimer = window.setTimeout(moveToNext, FIRST_MOVE_MS);

    return () => {
      cancelled = true;
      if (stepTimer !== undefined) window.clearTimeout(stepTimer);
      if (clickTimer !== undefined) window.clearTimeout(clickTimer);
    };
  }, [autoPlaying, interactionPaused, reduceMotion]);

  const handleSelect = (id: string) => {
    selectedRef.current = id;
    setSelectedId(id);
    setCursorId(id);
    setClickSeq((seq) => seq + 1);
    setAutoPlaying(false);
  };

  const pauseForInteraction = () => setInteractionPaused(true);
  const resumeAfterInteraction = () => setInteractionPaused(false);

  return (
    <div className="relative mx-auto w-full max-w-[440px]">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-canvas/65">
          
        </span>
        {reduceMotion ? (
          <span className="rounded-full border border-canvas/15 bg-canvas/[0.04] px-2.5 py-1 text-[9.5px] font-medium text-canvas/65">
            9 payer rule sets
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setAutoPlaying((playing) => !playing)}
            aria-label={
              autoPlaying
                ? "Pause automatic map tour"
                : "Start automatic map tour"
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-canvas/15 bg-canvas/[0.04] px-2.5 py-1 text-[9.5px] font-medium text-canvas/65 transition-colors hover:border-gold-300/30 hover:text-canvas focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-200"
          >
            {autoPlaying ? (
              <Pause className="size-2.5 fill-current" />
            ) : (
              <Play className="size-2.5 fill-current" />
            )}
            {autoPlaying ? "Pause tour" : "Play tour"}
          </button>
        )}
      </div>

      <div
        className="relative mt-3"
        onFocusCapture={pauseForInteraction}
        onBlurCapture={resumeAfterInteraction}
      >
        <div
          aria-hidden
          className="absolute inset-x-[8%] top-[12%] h-[68%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(220,186,118,0.12),transparent_70%)]"
        />
        <svg
          viewBox={MAP_VIEWBOX}
          role="img"
          aria-label="Stylized Texas map with illustrative example locations in El Paso, Amarillo, Dallas–Fort Worth, Austin, San Antonio, and Houston. Locations are examples, not customer sites."
          className="relative z-[1] h-auto w-full drop-shadow-[0_18px_48px_rgba(0,0,0,0.18)]"
        >
          <defs>
            <pattern
              id="texas-dots"
              width="13"
              height="13"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="1.6" cy="1.6" r="1.1" fill="#DCBA76" opacity="0.22" />
            </pattern>
            <linearGradient id="texas-fill" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#164A45" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#0B2B28" stopOpacity="0.5" />
            </linearGradient>
          </defs>
          <path d={TEXAS_PATH} fill="url(#texas-fill)" />
          <path d={TEXAS_PATH} fill="url(#texas-dots)" />
          <path
            d={TEXAS_PATH}
            fill="none"
            stroke="#DCBA76"
            strokeWidth="1.6"
            strokeLinejoin="round"
            opacity="0.62"
          />
        </svg>

        {MARKERS.map((marker) => {
          const isSelected = marker.id === selected.id;
          return (
            <button
              key={marker.id}
              type="button"
              onClick={() => handleSelect(marker.id)}
              aria-pressed={isSelected}
              aria-label={`${marker.city}, Texas — example ${INSURANCE_RULES[marker.insurer].label} scenario`}
              style={{
                left: `${((marker.x - MAP_VIEW.x) / MAP_VIEW.width) * 100}%`,
                top: `${((marker.y - MAP_VIEW.y) / MAP_VIEW.height) * 100}%`,
              }}
              className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full before:absolute before:-inset-2.5 before:content-[''] focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-200 focus-visible:ring-offset-2 focus-visible:ring-offset-teal-950"
            >
              {isSelected && (
                <span
                  aria-hidden
                  className="absolute inset-0 -z-10 animate-ring-pulse rounded-full bg-gold-300/35"
                />
              )}
              <span
                aria-hidden
                className={cn(
                  "block rounded-full border transition-all duration-200",
                  isSelected
                    ? "size-3.5 border-canvas bg-gold-300 shadow-[0_0_0_5px_rgba(220,186,118,0.16)]"
                    : "size-2.5 border-gold-200/70 bg-teal-950 group-hover:scale-125 group-hover:bg-gold-300",
                )}
              />
              {isSelected && (
                <span
                  className={cn(
                    "absolute top-1/2 hidden -translate-y-1/2 whitespace-nowrap rounded-full bg-teal-950/90 px-2.5 py-1 text-[9.5px] font-semibold tracking-wide text-canvas shadow-sm ring-1 ring-canvas/10 md:block",
                    marker.labelSide === "right"
                      ? "left-5"
                      : "right-5",
                  )}
                >
                  {marker.city}
                </span>
              )}
            </button>
          );
        })}

        {!reduceMotion && (
          <div
            aria-hidden
            className="pointer-events-none absolute z-20"
            style={{
              left: `${((cursor.x - MAP_VIEW.x) / MAP_VIEW.width) * 100}%`,
              top: `${((cursor.y - MAP_VIEW.y) / MAP_VIEW.height) * 100}%`,
              transition:
                "left 650ms cubic-bezier(0.22, 0.61, 0.36, 1), top 650ms cubic-bezier(0.22, 0.61, 0.36, 1)",
            }}
          >
            <span
              key={`ripple-${clickSeq}`}
              className="absolute -left-4 -top-4 size-8 animate-cursor-ripple rounded-full border border-gold-200/70 bg-gold-300/20"
            />
            <span
              key={`pointer-${clickSeq}`}
              className="block origin-top-left animate-cursor-tap drop-shadow-[0_3px_5px_rgba(0,0,0,0.45)]"
            >
              <svg width="20" height="24" viewBox="0 0 20 24" fill="none">
                <path
                  d="M0.8 0.9 17.6 12.4l-7.5 1.15-4.6 8.1L0.8 0.9Z"
                  fill="#FFFDF9"
                  stroke="#0B2B28"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </div>
        )}
      </div>

      {/* <div
        aria-live={autoPlaying && !interactionPaused ? "off" : "polite"}
        onMouseEnter={pauseForInteraction}
        onMouseLeave={resumeAfterInteraction}
        onFocusCapture={pauseForInteraction}
        onBlurCapture={resumeAfterInteraction}
        className="relative z-10 mx-auto -mt-4 w-full max-w-[420px] rounded-2xl border border-white/60 bg-canvas p-4 text-ink shadow-[0_24px_60px_-24px_rgba(0,0,0,0.5)]"
      >
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-50 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-gold-800 ring-1 ring-inset ring-gold-200/80">
            <MapPin className="size-3" />
            Example marker
          </span>
          <span className="text-[9px] font-medium uppercase tracking-[0.1em] text-ink-muted/60">
            {selected.city}, TX
          </span>
        </div>

        <div className="mt-3 flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="font-display text-[20px] font-semibold leading-tight tracking-[-0.02em] text-ink">
              {shortPayer(rule.label)}
            </p>
            <p className="mt-0.5 text-[10.5px] leading-4 text-ink-muted">
              Example payer scenario in the demo
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-display text-[30px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-ink">
              {rule.filingDeadlineDays}
              <span className="ml-0.5 text-[12px] font-medium tracking-normal text-ink-muted">
                days
              </span>
            </p>
            <p className="mt-1 text-[8.5px] font-semibold uppercase tracking-[0.12em] text-ink-muted/60">
              Filing window
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-2.5">
          <p className="text-[9.5px] leading-4 text-ink-muted/75">
            Locations are examples — not customer sites.
          </p>
          <Link
            href={`/dashboard?insurer=${selected.insurer}`}
            className="group inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-gold-800 transition-colors hover:text-gold-700"
          >
            View queue
            <ArrowUpRight className="size-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div> */}
    </div>
  );
}

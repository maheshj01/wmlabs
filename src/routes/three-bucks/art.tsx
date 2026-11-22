import React, { useEffect, useMemo, useRef, useState } from "react";
import { prefersReducedMotion, useInView } from "../epoch/landing/hooks";

/* ------------------------------------------------------------------ */
/* Scattered bills, like the App Store header art, drifting slowly     */
/* and leaning with the cursor.                                        */
/* ------------------------------------------------------------------ */

const PALETTES = {
  paper: [
    { fill: "#E2F1E8", line: "#CFE7D9" },
    { fill: "#E7EBFF", line: "#D5DCFF" },
    { fill: "#FBF0DC", line: "#F3E2C2" },
  ],
  ink: [
    { fill: "#16301F", line: "#1F4A2E" },
    { fill: "#1D2340", line: "#2B3463" },
    { fill: "#2E2412", line: "#4A3A1B" },
  ],
};

interface Bill {
  left: number; // % of the container
  top: number;
  width: number; // px
  rotate: number;
  depth: number; // 0.3 (far) .. 1 (near)
  color: number;
  drift: number; // seconds per drift cycle
  delay: number;
}

/** Small deterministic generator, so the layout is the same on every visit. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeBills(count: number, seed: number): Bill[] {
  const rand = seeded(seed);
  return Array.from({ length: count }, (_, i) => ({
    left: rand() * 100,
    top: rand() * 100,
    width: 70 + rand() * 110,
    rotate: -40 + rand() * 80,
    depth: 0.3 + rand() * 0.7,
    color: i % 3,
    drift: 9 + rand() * 9,
    delay: -rand() * 18,
  }));
}

export const BillsBackdrop: React.FC<{
  tone?: keyof typeof PALETTES;
  count?: number;
  seed?: number;
  className?: string;
}> = ({ tone = "paper", count = 26, seed = 7, className = "" }) => {
  const bills = useMemo(() => makeBills(count, seed), [count, seed]);
  const ref = useRef<HTMLDivElement>(null);
  const palette = PALETTES[tone];

  // Lean the bills away from the cursor; nearer bills move more.
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const rect = el.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        el.style.setProperty("--px", x.toFixed(3));
        el.style.setProperty("--py", y.toFixed(3));
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} className={`tb-bills pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden>
      {bills.map((b, i) => {
        const { fill, line } = palette[b.color];
        return (
          <div
            key={i}
            className="tb-bill-lean absolute"
            style={
              {
                left: `${b.left}%`,
                top: `${b.top}%`,
                "--depth": b.depth,
              } as React.CSSProperties
            }
          >
            <div
              className="tb-bill-drift"
              style={{ animationDuration: `${b.drift}s`, animationDelay: `${b.delay}s` }}
            >
              <div
                className="rounded-[10px] p-[6%]"
                style={{
                  width: b.width,
                  height: b.width * 0.6,
                  background: fill,
                  border: `2px solid ${line}`,
                  transform: `translate(-50%, -50%) rotate(${b.rotate}deg)`,
                  opacity: 0.55 + b.depth * 0.45,
                }}
              >
                <div className="h-full w-full rounded-[6px]" style={{ border: `1.5px solid ${line}` }} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* The icon's three bills, fanning out when they come into view.       */
/* ------------------------------------------------------------------ */

const FAN = [
  { color: "#B7791F", deg: -18 },
  { color: "#4057D6", deg: -6 },
  { color: "#1D7A52", deg: 7 },
];

export const FannedMark: React.FC<{ size?: number; className?: string }> = ({ size = 72, className = "" }) => {
  const [ref, inView] = useInView<HTMLButtonElement>(0.4);
  const [spread, setSpread] = useState(1);
  const fanned = inView || prefersReducedMotion();

  return (
    <button
      ref={ref}
      type="button"
      aria-label="Three Bucks logo. Hover or tap to fan the bills."
      onMouseEnter={() => setSpread(1.6)}
      onMouseLeave={() => setSpread(1)}
      onClick={() => setSpread((s) => (s > 1 ? 1 : 1.6))}
      className={`inline-block cursor-pointer rounded-[22%] bg-tb-paper shadow-[0_18px_40px_-18px_rgba(21,23,26,0.35)] ${className}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden>
        {FAN.map(({ color, deg }, i) => (
          <g
            key={color}
            className="tb-fan-bill"
            style={{
              transform: `rotate(${fanned ? deg * spread : 0}deg)`,
              transitionDelay: `${fanned ? i * 90 : 0}ms`,
            }}
          >
            <rect x="22" y="35" width="56" height="34" rx="5.5" fill={color} />
            {i === FAN.length - 1 && (
              <>
                <rect
                  x="26"
                  y="39"
                  width="48"
                  height="26"
                  rx="3.2"
                  fill="none"
                  stroke="#FAF9F6"
                  strokeOpacity="0.35"
                  strokeWidth="1.3"
                />
                <text
                  x="50"
                  y="52.5"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontFamily="Inter, ui-sans-serif, system-ui, sans-serif"
                  fontWeight={800}
                  fontSize="24"
                  fill="#FAF9F6"
                >
                  $
                </text>
              </>
            )}
          </g>
        ))}
      </svg>
    </button>
  );
};

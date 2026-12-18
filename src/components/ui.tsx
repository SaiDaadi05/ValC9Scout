"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

const ICONS: Record<string, ReactNode> = {
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  download: <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />,
  check: <path d="M5 12l4 4 10-10" />,
  spark: (
    <>
      <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" />
      <path d="M19 15l.8 2.2 2.2.8-2.2.8L19 21l-.8-2.2-2.2-.8 2.2-.8z" />
    </>
  ),
  play: <path d="M7 4l13 8-13 8z" />,
  pause: <path d="M7 4h4v16H7zM14 4h4v16h-4z" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  back: <path d="M19 12H5M11 6l-6 6 6 6" />,
  target: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  send: <path d="M4 12l16-8-6 16-3-7z" />,
  pen: <path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3" />,
};

export function Icon({ name, size = 18 }: { name: keyof typeof ICONS | string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {ICONS[name]}
    </svg>
  );
}

export function Card({ children, className = "", accent, style, id }: { children: ReactNode; className?: string; accent?: string; style?: CSSProperties; id?: string }) {
  return (
    <section
      id={id}
      className={`flex min-w-0 flex-col gap-3.5 rounded-2xl border border-slate-200 bg-white p-5 ${className}`}
      style={{ ...(accent ? { borderTop: `5px solid ${accent}` } : {}), ...style }}
    >
      {children}
    </section>
  );
}

export function SectionTitle({ children, sub, color = "#6366F1", right }: { children: ReactNode; sub?: ReactNode; color?: string; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
      <span className="h-[18px] w-[5px] rounded-sm" style={{ background: color }} />
      <h2 className="font-display text-[17px] font-semibold">{children}</h2>
      {sub && <span className="text-[13px] text-slate-500">{sub}</span>}
      {right && <div className="ml-auto flex flex-wrap items-center gap-2">{right}</div>}
    </div>
  );
}

export function Chip({ children, color = "#4338CA", tint = "#EEF2FF", solid = false }: { children: ReactNode; color?: string; tint?: string; solid?: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1 self-start whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold"
      style={solid ? { background: color, color: "#fff" } : { background: tint, color }}
    >
      {children}
    </span>
  );
}

export function Bar({ value, max = 1, color, width = 72, height = 8, label }: { value: number; max?: number; color: string; width?: number | string; height?: number; label?: ReactNode }) {
  const w = Math.max(0, Math.min(1, max ? value / max : 0));
  return (
    <div className={`flex items-center gap-2 ${typeof width === "string" ? "w-full min-w-0" : ""}`}>
      <div className={`rounded-full bg-slate-200 ${typeof width === "string" ? "min-w-0 flex-1" : "flex-none"}`} style={{ width: typeof width === "string" ? undefined : width, height }}>
        <div className="rounded-full" style={{ width: `${w * 100}%`, height, background: color }} />
      </div>
      {label !== undefined && <span className="whitespace-nowrap tabular-nums">{label}</span>}
    </div>
  );
}

export function Stat({ label, value, sub, color = "#0F172A" }: { label: string; value: ReactNode; sub?: ReactNode; color?: string }) {
  return (
    <div className="flex min-w-[120px] flex-1 flex-col gap-1 rounded-xl border border-slate-200 bg-white px-4 py-3">
      <span className="text-xs font-medium text-slate-500">{label}</span>
      <span className="font-display text-2xl font-bold tabular-nums" style={{ color }}>
        {value}
      </span>
      {sub && <span className="text-xs text-slate-500">{sub}</span>}
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange, color = "#4338CA" }: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; color?: string }) {
  return (
    <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-slate-50 p-0.5" role="radiogroup">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`rounded-md px-3 py-1.5 text-[13px] font-semibold transition-colors ${on ? "text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
            style={on ? { background: color } : undefined}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({ on, onClick, color, children }: { on: boolean; onClick: () => void; color: string; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[13px] font-semibold transition-colors"
      style={on ? { borderColor: color, background: `${color}14`, color: "#0F172A" } : { borderColor: "#E2E8F0", color: "#64748B" }}
    >
      <span className="h-3 w-3 rounded-full" style={{ background: on ? color : "#CBD5E1" }} />
      {children}
    </button>
  );
}

/** Small vertical histogram. */
export function MiniBars({ values, labels, color = "#6366F1", height = 64, highlight }: { values: number[]; labels?: string[]; color?: string; height?: number; highlight?: number }) {
  const max = Math.max(1, ...values);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-end gap-[3px]" style={{ height }}>
        {values.map((v, i) => (
          <div
            key={i}
            title={labels ? `${labels[i]}: ${v}` : String(v)}
            className="flex-1 rounded-t-sm"
            style={{ height: `${Math.max(2, (v / max) * 100)}%`, background: color, opacity: highlight === undefined || highlight === i ? 1 : 0.35 }}
          />
        ))}
      </div>
      {labels && (
        <div className="flex gap-[3px] text-[10px] text-slate-500">
          {labels.map((l, i) => (
            <span key={i} className="flex-1 truncate text-center">
              {l}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** One horizontal bar split into colored segments. */
export function Stacked({ parts, height = 12 }: { parts: { value: number; color: string; label: string }[]; height?: number }) {
  const total = parts.reduce((a, b) => a + b.value, 0) || 1;
  return (
    <div className="flex w-full overflow-hidden rounded-full bg-slate-100" style={{ height }}>
      {parts.map((p, i) => (
        <div key={i} title={`${p.label}: ${p.value}`} style={{ width: `${(p.value / total) * 100}%`, background: p.color }} />
      ))}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">{children}</div>;
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-[13px] font-semibold text-teal-700 hover:text-teal-900">
      {children}
    </Link>
  );
}

export function Callout({ color, tint, children }: { color: string; tint: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl p-3" style={{ background: tint }}>
      <span className="flex-none" style={{ color }}>
        <Icon name="check" />
      </span>
      <span className="font-medium leading-snug">{children}</span>
    </div>
  );
}

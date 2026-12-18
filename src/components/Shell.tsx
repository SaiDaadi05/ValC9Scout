"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useMatch } from "./MatchContext";
import { STEPS } from "./steps";
import { Icon } from "./ui";
import type { TeamMeta } from "@/lib/types";

function TeamSelect({ value, onChange, teams, label, dot }: { value: string; onChange: (v: string) => void; teams: TeamMeta[]; label: string; dot: string }) {
  const vct = teams.filter((t) => t.circuit === "vct");
  const gc = teams.filter((t) => t.circuit === "gc");
  return (
    <label className="flex flex-col gap-1">
      <span className="flex items-center gap-2 text-[11px] font-semibold tracking-wide text-slate-400">
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: dot }} />
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-2 text-sm font-semibold text-slate-50 outline-none focus:border-indigo-400"
      >
        <optgroup label="VCT Americas and Masters">
          {vct.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({t.maps} maps)
            </option>
          ))}
        </optgroup>
        <optgroup label="Game Changers">
          {gc.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({t.maps} maps)
            </option>
          ))}
        </optgroup>
      </select>
    </label>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { index, usId, themId, setUs, setThem, them, us } = useMatch();
  const [open, setOpen] = useState(false);
  const teams = index?.teams ?? [];
  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-900">
      <button
        className="fixed left-3 top-3 z-40 rounded-lg bg-slate-900 p-2 text-white lg:hidden"
        onClick={() => setOpen((o) => !o)}
        aria-label="Toggle navigation"
      >
        <Icon name="menu" />
      </button>
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-[272px] flex-col gap-5 overflow-y-auto bg-slate-900 px-3.5 py-5 text-slate-50 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <Link href="/plan" className="flex items-center gap-2.5 px-2">
          <svg width="30" height="30" viewBox="0 0 28 28" aria-hidden>
            <defs>
              <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#6366F1" />
                <stop offset="1" stopColor="#EC4899" />
              </linearGradient>
            </defs>
            <rect width="28" height="28" rx="7" fill="url(#lg)" />
            <path d="M7 19l5-10 4 7 2-3 3 6" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
          </svg>
          <span className="font-display text-[19px] font-bold">ValC9Scout</span>
        </Link>
        <div className="flex flex-col gap-2.5 rounded-xl bg-slate-800/60 p-3">
          <span className="text-[11px] font-semibold tracking-wider text-slate-400">MATCHUP</span>
          <TeamSelect label="OUR TEAM" value={usId} onChange={setUs} teams={teams} dot="#38BDF8" />
          <TeamSelect label="OPPONENT" value={themId} onChange={setThem} teams={teams} dot="#FB7185" />
          {them && us && (
            <span className="text-xs leading-snug text-slate-400">
              {them.team.series} {them.team.name} series, {them.team.maps} maps. Last played {them.team.last}.
            </span>
          )}
        </div>
        <nav aria-label="Match prep" className="flex flex-col gap-1">
          <span className="px-2 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-400">MATCH PREP · {STEPS.length} STEPS</span>
          {STEPS.map((s) => {
            const on = path === s.href;
            return (
              <Link
                key={s.href}
                href={s.href}
                onClick={() => setOpen(false)}
                className={`flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-slate-800 ${on ? "bg-slate-800" : ""}`}
                style={on ? { boxShadow: `inset 3px 0 0 ${s.color}` } : undefined}
              >
                <span
                  className="flex h-7 w-7 flex-none items-center justify-center rounded-full text-[13px] font-bold"
                  style={on ? { background: s.color, color: "#fff" } : { border: `2px solid ${s.color}`, color: s.color }}
                >
                  {s.n}
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className={on ? "font-bold" : "font-semibold"}>{s.title}</span>
                  <span className="text-xs text-slate-400">{s.sub}</span>
                </span>
                {s.n === 8 && <span className="ml-auto self-center rounded-full bg-violet-500 px-2 py-0.5 text-[10px] font-bold">SOON</span>}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto flex flex-col gap-2 px-1">
          <Link
            href="/coach"
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-white"
            style={{ background: "linear-gradient(120deg,#7C3AED,#C026D3)" }}
          >
            <Icon name="spark" /> Ask Coach AI
          </Link>
          <Link
            href="/brief"
            onClick={() => setOpen(false)}
            className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold hover:bg-slate-800 ${path === "/brief" ? "border-violet-400 text-white" : "border-slate-700 text-slate-200"}`}
          >
            <Icon name="download" /> Export one-page brief
          </Link>
          <span className="px-1 text-xs leading-snug text-slate-400">
            Data: GRID esports feeds, {Object.values(index?.events ?? {}).reduce((a, b) => a + b, 0)} series across{" "}
            {Object.keys(index?.events ?? {}).length} events.
          </span>
        </div>
      </aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}

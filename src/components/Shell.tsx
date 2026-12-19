"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useMatch } from "./MatchContext";
import { pageFor, SECTIONS } from "./nav";
import { FilterPanel } from "./FilterPanel";
import { CoachPanel } from "./CoachPanel";
import { Icon } from "./ui";
import { THEM_COLOR, US_COLOR } from "@/lib/format";
import type { TeamMeta } from "@/lib/types";

function TeamSelect({ value, onChange, teams, label, dot }: { value: string; onChange: (v: string) => void; teams: TeamMeta[]; label: string; dot: string }) {
  const vct = teams.filter((t) => t.circuit === "vct");
  const gc = teams.filter((t) => t.circuit === "gc");
  return (
    <label className="flex items-center gap-2">
      <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: dot }} aria-hidden />
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-w-0 truncate rounded-lg border border-transparent bg-transparent py-1 pr-1 text-[14px] font-semibold text-slate-900 outline-none hover:border-slate-200 focus:border-teal-400"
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

function Rail({ onCoach, coachOpen }: { onCoach: () => void; coachOpen: boolean }) {
  const path = usePathname();
  const page = pageFor(path);
  return (
    <nav aria-label="Sections" className="sticky top-0 z-40 flex h-screen w-16 flex-none flex-col items-center gap-1.5 border-r border-slate-200 bg-rail py-4">
      <Link href="/plan" aria-label="ValC9Scout home" className="mb-3">
        <svg width="34" height="34" viewBox="0 0 28 28" aria-hidden>
          <rect width="28" height="28" rx="8" fill="#0EA5E9" />
          <path d="M7 19l5-10 4 7 2-3 3 6" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      </Link>
      {SECTIONS.map((s) => {
        const on = page.section.key === s.key;
        return (
          <Link
            key={s.key}
            href={s.pages[0].href}
            title={s.label}
            aria-label={s.label}
            aria-current={on ? "page" : undefined}
            className="group relative flex h-11 w-11 items-center justify-center rounded-xl transition-colors hover:bg-slate-100"
            style={on ? { background: `${s.color}26`, color: s.color } : { color: "#8492A8" }}
          >
            <Icon name={s.icon} size={21} />
            {on && <span className="absolute -left-2.5 h-6 w-1 rounded-r-full" style={{ background: s.color }} />}
            <span className="pointer-events-none absolute left-14 z-50 hidden whitespace-nowrap rounded-md bg-slate-200 px-2 py-1 text-xs font-semibold text-slate-900 group-hover:block">{s.label}</span>
          </Link>
        );
      })}
      <div className="mt-auto flex flex-col items-center gap-1.5">
        <button
          onClick={onCoach}
          aria-label={coachOpen ? "Hide Coach AI panel" : "Show Coach AI panel"}
          aria-pressed={coachOpen}
          title="Coach AI panel"
          className="flex h-11 w-11 items-center justify-center rounded-xl transition-colors hover:bg-slate-100"
          style={{ color: coachOpen ? "#A78BFA" : "#8492A8" }}
        >
          <Icon name="panel" size={20} />
        </button>
        <Link href="/brief" aria-label="One-page brief" title="One-page brief" className="flex h-11 w-11 items-center justify-center rounded-xl text-[#8492A8] hover:bg-slate-100">
          <Icon name="download" size={20} />
        </Link>
      </div>
    </nav>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const page = pageFor(path);
  const section = page.section;
  const { index, usId, themId, setUs, setThem, them, coachOpen, setCoachOpen } = useMatch();
  const [sideOpen, setSideOpen] = useState(false);
  const teams = index?.teams ?? [];
  const print = path === "/brief";
  return (
    <div className="flex min-h-screen bg-canvas text-slate-800">
      <Rail onCoach={() => setCoachOpen(!coachOpen)} coachOpen={coachOpen} />

      <button
        className="fixed bottom-4 left-20 z-40 flex items-center gap-1.5 rounded-full bg-teal-500 px-4 py-2.5 text-[13px] font-semibold text-[#0B1120] shadow-lg lg:hidden"
        onClick={() => setSideOpen((o) => !o)}
        aria-expanded={sideOpen}
      >
        <Icon name="filter" size={15} /> {sideOpen ? "Close" : "Matchup and filters"}
      </button>

      <aside
        aria-label="Matchup, pages and filters"
        className={`scroll-thin fixed inset-y-0 left-16 z-30 flex w-[268px] flex-col gap-5 overflow-y-auto border-r border-slate-200 bg-panel px-3.5 py-5 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sideOpen ? "translate-x-0" : "-translate-x-[calc(100%+4rem)]"} ${print ? "lg:hidden" : ""}`}
      >
        <div className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-canvas px-3 py-2.5">
          <span className="text-[11px] font-semibold tracking-wider text-slate-400">MATCHUP</span>
          <TeamSelect label="Our team" value={usId} onChange={setUs} teams={teams} dot={US_COLOR} />
          <TeamSelect label="Opponent" value={themId} onChange={setThem} teams={teams} dot={THEM_COLOR} />
          {them && (
            <span className="text-[11.5px] leading-snug text-slate-400">
              {them.team.series} series, {them.team.maps} maps scouted. Last played {them.team.last}.
            </span>
          )}
        </div>

        <div className="flex flex-col gap-0.5">
          <span className="px-1 pb-1 text-[11px] font-semibold tracking-wider" style={{ color: section.color }}>
            {section.label.toUpperCase()}
          </span>
          {section.pages.map((p) => {
            const on = p.href === page.href;
            return (
              <Link
                key={p.href}
                href={p.href}
                onClick={() => setSideOpen(false)}
                className={`flex flex-col rounded-lg px-2.5 py-2 transition-colors ${on ? "bg-slate-200" : "hover:bg-slate-100"}`}
                aria-current={on ? "page" : undefined}
              >
                <span className={`text-[14px] ${on ? "font-semibold text-slate-950" : "text-slate-700"}`}>{p.title}</span>
                <span className="text-[12px] text-slate-400">{p.sub}</span>
              </Link>
            );
          })}
        </div>

        <FilterPanel page={page} />

        <span className="mt-auto px-1 pt-2 text-[11.5px] leading-snug text-slate-400">
          Data: GRID esports feeds, {Object.values(index?.events ?? {}).reduce((a, b) => a + b, 0)} series across {Object.keys(index?.events ?? {}).length} events.
        </span>
      </aside>

      <main className="min-w-0 flex-1">{children}</main>

      {coachOpen && !print && (
        <aside aria-label="Coach AI" className="fixed inset-y-0 right-0 z-40 w-[340px] max-w-[92vw] border-l border-slate-200 bg-panel shadow-2xl 2xl:sticky 2xl:top-0 2xl:h-screen 2xl:shadow-none">
          <CoachPanel page={page} onClose={() => setCoachOpen(false)} />
        </aside>
      )}
    </div>
  );
}

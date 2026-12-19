"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useMatch } from "./MatchContext";
import { pageFor, SECTIONS } from "./nav";
import { FilterPanel } from "./FilterPanel";
import { CoachPanel } from "./CoachPanel";
import { Icon } from "./ui";
import { ACCENT, THEM_COLOR, US_COLOR } from "@/lib/format";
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
        className="w-full min-w-0 truncate rounded-md border border-transparent bg-transparent py-1 pr-1 text-[14px] font-semibold text-slate-900 outline-none hover:border-slate-200 focus:border-sky-400"
      >
        <optgroup label="VCT Americas and Masters">
          {vct.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </optgroup>
        <optgroup label="Game Changers">
          {gc.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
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
  const item = "flex w-[60px] flex-col items-center gap-1 rounded-lg py-2 text-[11px] font-medium transition-colors";
  return (
    <nav aria-label="Sections" className="sticky top-0 z-40 flex h-screen w-[76px] flex-none flex-col items-center gap-1 border-r border-slate-100 bg-rail py-4">
      <Link href="/plan" aria-label="ValC9Scout home" className="mb-4">
        <svg width="30" height="30" viewBox="0 0 28 28" aria-hidden>
          <rect width="28" height="28" rx="8" fill={ACCENT} />
          <path d="M7 19l5-10 4 7 2-3 3 6" fill="none" stroke="#0B1120" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      </Link>
      {SECTIONS.filter((s) => s.key !== "coach").map((s) => {
        const on = page.section.key === s.key;
        return (
          <Link
            key={s.key}
            href={s.pages[0].href}
            aria-current={on ? "page" : undefined}
            className={`${item} ${on ? "bg-slate-100 text-slate-950" : "text-slate-400 hover:text-slate-700"}`}
          >
            <span style={on ? { color: ACCENT } : undefined}>
              <Icon name={s.icon} size={20} />
            </span>
            {s.label}
          </Link>
        );
      })}
      <div className="mt-auto flex flex-col items-center gap-1">
        <Link href="/coach" aria-current={page.href === "/coach" ? "page" : undefined} className={`${item} ${page.href === "/coach" ? "bg-slate-100 text-slate-950" : "text-slate-400 hover:text-slate-700"}`}>
          <span style={page.href === "/coach" ? { color: ACCENT } : undefined}>
            <Icon name="pen" size={20} />
          </span>
          Board
        </Link>
        <button onClick={onCoach} aria-pressed={coachOpen} className={`${item} ${coachOpen ? "bg-slate-100 text-slate-950" : "text-slate-400 hover:text-slate-700"}`}>
          <span style={coachOpen ? { color: ACCENT } : undefined}>
            <Icon name="spark" size={20} />
          </span>
          Ask AI
        </button>
      </div>
    </nav>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const page = pageFor(path);
  const { index, usId, themId, setUs, setThem, coachOpen, setCoachOpen } = useMatch();
  const [sideOpen, setSideOpen] = useState(false);
  const teams = index?.teams ?? [];
  const print = path === "/brief";
  const hasFilters = page.filters.length > 0;
  return (
    <div className="flex min-h-screen bg-canvas text-slate-800">
      <Rail onCoach={() => setCoachOpen(!coachOpen)} coachOpen={coachOpen} />

      {!print && (
        <button
          className="fixed bottom-4 left-24 z-40 flex items-center gap-1.5 rounded-full bg-slate-200 px-4 py-2.5 text-[13px] font-medium text-slate-950 shadow-lg lg:hidden"
          onClick={() => setSideOpen((o) => !o)}
          aria-expanded={sideOpen}
        >
          <Icon name={sideOpen ? "x" : "filter"} size={15} /> {sideOpen ? "Close" : "Filters"}
        </button>
      )}

      <aside
        aria-label="Matchup and filters"
        className={`scroll-thin fixed inset-y-0 left-[76px] z-30 flex w-[248px] flex-none flex-col gap-6 overflow-y-auto border-r border-slate-100 bg-panel px-4 py-5 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sideOpen ? "translate-x-0" : "-translate-x-[calc(100%+76px)]"} ${print ? "lg:hidden" : ""}`}
      >
        <div className="flex flex-col gap-1">
          <TeamSelect label="Our team" value={usId} onChange={setUs} teams={teams} dot={US_COLOR} />
          <span className="pl-[18px] text-[11px] text-slate-400">vs</span>
          <TeamSelect label="Opponent" value={themId} onChange={setThem} teams={teams} dot={THEM_COLOR} />
        </div>
        {hasFilters && <FilterPanel page={page} />}
      </aside>

      <main className="min-w-0 flex-1">{children}</main>

      {coachOpen && !print && (
        <aside aria-label="Coach AI" className="fixed inset-y-0 right-0 z-40 w-[340px] max-w-[92vw] border-l border-slate-100 bg-panel shadow-2xl 2xl:sticky 2xl:top-0 2xl:h-screen 2xl:shadow-none">
          <CoachPanel page={page} onClose={() => setCoachOpen(false)} />
        </aside>
      )}
    </div>
  );
}

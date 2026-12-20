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
import { DATA_VERSION, type TeamMeta } from "@/lib/types";

function TeamSelect({ value, onChange, teams, label, color }: { value: string; onChange: (v: string) => void; teams: TeamMeta[]; label: string; color: string }) {
  const vct = teams.filter((t) => t.circuit === "vct");
  const gc = teams.filter((t) => t.circuit === "gc");
  const cur = teams.find((t) => t.id === value);
  return (
    <label className="group relative flex cursor-pointer items-center gap-3 rounded-lg bg-canvas px-3 py-2.5 transition-colors hover:bg-slate-50" style={{ boxShadow: `inset 3px 0 0 ${color}` }}>
      <span className="flex h-9 w-9 flex-none items-center justify-center rounded-md font-display text-[15px] font-bold" style={{ background: `${color}22`, color }}>
        {(cur?.name ?? "?").replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase()}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em]" style={{ color }}>
          {label}
        </span>
        <span className="truncate font-display text-[17px] font-semibold leading-tight text-slate-950">{cur?.name ?? "Pick a team"}</span>
        {cur && <span className="text-[11.5px] text-slate-400">{cur.maps} maps scouted</span>}
      </span>
      <span className="text-slate-400 group-hover:text-slate-700">
        <Icon name="chevron" size={16} />
      </span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0">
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
        className={`scroll-thin fixed inset-y-0 left-[76px] z-30 flex w-[268px] flex-none flex-col gap-6 overflow-y-auto border-r border-slate-100 bg-panel px-4 py-5 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sideOpen ? "translate-x-0" : "-translate-x-[calc(100%+76px)]"} ${print ? "lg:hidden" : ""}`}
      >
        <section aria-label="Matchup" className="flex flex-col gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Matchup</span>
          <div className="relative flex flex-col gap-1.5">
            <TeamSelect label="Your team" value={usId} onChange={setUs} teams={teams} color={US_COLOR} />
            <span className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-slate-200 bg-panel px-2 py-0.5 font-display text-[11px] font-bold tracking-wider text-slate-500">VS</span>
            <TeamSelect label="Scouting" value={themId} onChange={setThem} teams={teams} color={THEM_COLOR} />
          </div>
        </section>
        {hasFilters && <FilterPanel page={page} />}
      </aside>

      <main className="min-w-0 flex-1">
        <StaleData />
        {children}
      </main>

      {coachOpen && !print && (
        <aside aria-label="Coach AI" className="fixed inset-y-0 right-0 z-40 w-[340px] max-w-[92vw] border-l border-slate-100 bg-panel shadow-2xl 2xl:sticky 2xl:top-0 2xl:h-screen 2xl:shadow-none">
          <CoachPanel page={page} onClose={() => setCoachOpen(false)} />
        </aside>
      )}
    </div>
  );
}

/** Shown when data/generated was built by an older pipeline than this app expects. */
function StaleData() {
  const { index } = useMatch();
  if (!index || (index.dataVersion ?? 1) >= DATA_VERSION) return null;
  return (
    <div role="alert" className="mx-6 mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-sky-400/40 bg-sky-400/10 px-4 py-3 text-[13.5px] text-slate-800">
      <b className="text-sky-300">Your data is out of date.</b>
      <span>Player movement, round replays and duel paths need a rebuild. Stop the app, run</span>
      <code className="rounded bg-canvas px-1.5 py-0.5 text-[12.5px] text-slate-950">npm run pipeline</code>
      <span>(about 10 minutes the first time), then start it again.</span>
    </div>
  );
}

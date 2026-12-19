"use client";

import { useMemo, type ReactNode } from "react";
import { useMatch } from "./MatchContext";
import { pageFor } from "./nav";
import { Icon } from "./ui";
import { sameFiltersForUs, scopeOf, type Scope } from "@/lib/filters";
import type { League, TeamProfile } from "@/lib/types";

export interface Ready {
  us: TeamProfile;
  them: TeamProfile;
  league: League | undefined;
  /** the opponent's data under this page's filters */
  scope: Scope;
  /** our team's data under the same filters (no player filter) */
  usScope: Scope;
}

/** Frame for every tab: header with the active filters, then the page body once data has loaded. */
export function Page({ href, title, actions, children }: { href: string; title: (r: Ready) => ReactNode; actions?: ReactNode; children: (r: Ready) => ReactNode }) {
  const page = pageFor(href);
  const { us, them, league, error, loading, filters, coachOpen, setCoachOpen } = useMatch();
  const scope = useMemo(() => (them ? scopeOf(them, filters, page.filters, { singleMap: page.singleMap }) : null), [them, filters, page]);
  const usScope = useMemo(() => (us ? scopeOf(us, filters, sameFiltersForUs(page.filters), { singleMap: page.singleMap, forUs: true }) : null), [us, filters, page]);
  const ready = us && them && scope && usScope ? { us, them, league, scope, usScope } : null;
  return (
    <div className="mx-auto flex max-w-[1500px] flex-col gap-5 px-4 pb-24 pt-5 sm:px-7 lg:pb-10">
      <header className="flex flex-wrap items-end gap-x-5 gap-y-3 border-b border-slate-200 pb-4">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-[12.5px] text-slate-400">
            <span style={{ color: page.section.color }} className="font-semibold">
              {page.section.label}
            </span>
            {page.section.pages.length > 1 && <> / {page.title}</>}
          </span>
          <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-slate-950">{ready ? title(ready) : page.title}</h1>
          {ready && page.filters.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[12px]">
              {(ready.scope.labels.length ? ready.scope.labels : ["All rounds"]).map((l) => (
                <span key={l} className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium text-slate-600">
                  {l}
                </span>
              ))}
              <span className="text-slate-400">
                {ready.scope.rounds.length.toLocaleString()} rounds from {ready.scope.games.length} maps
              </span>
              {!ready.scope.linked && ready.scope.narrowed && <span className="text-amber-300">Rebuild the data (npm run pipeline) so map dots follow the round filters.</span>}
            </div>
          )}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {actions}
          {page.href !== "/coach" && !coachOpen && (
            <button onClick={() => setCoachOpen(true)} className="flex items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-3.5 py-2 text-[13px] font-semibold text-violet-800 hover:border-violet-400">
              <Icon name="spark" size={16} /> Ask Coach AI
            </button>
          )}
        </div>
      </header>
      {error === "missing" ? (
        <MissingData />
      ) : error ? (
        <div className="rounded-xl bg-rose-50 p-4 text-rose-800">Could not load data: {error}</div>
      ) : !ready || loading ? (
        <Loading />
      ) : ready.scope.rounds.length === 0 && page.filters.length > 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">No rounds match these filters. Loosen them in the panel on the left.</div>
      ) : (
        children(ready)
      )}
    </div>
  );
}

function Loading() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-44 animate-pulse rounded-2xl bg-panel" />
      ))}
    </div>
  );
}

function MissingData() {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-6">
      <h2 className="font-display text-lg font-bold text-amber-900">Scouting data has not been built yet</h2>
      <p className="text-amber-900">
        The GRID match data is licensed for the hackathon and is never stored in this repository. Build it locally:
      </p>
      <pre className="overflow-x-auto rounded-lg bg-canvas p-4 text-sm text-slate-800">
        {`git clone https://github.com/cloud9esports/stl-hackathon-2026-grid-starter ../stl-hackathon-2026-grid-starter
pip install -r pipeline/requirements.txt
npm run pipeline`}
      </pre>
    </div>
  );
}

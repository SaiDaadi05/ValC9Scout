"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useMatch } from "./MatchContext";
import { STEPS } from "./steps";
import { Icon } from "./ui";
import type { League, TeamProfile } from "@/lib/types";

interface Ready {
  us: TeamProfile;
  them: TeamProfile;
  league: League | undefined;
}

export function StepPage({ n, title, actions, children }: { n: number; title: (r: Ready) => ReactNode; actions?: ReactNode; children: (r: Ready) => ReactNode }) {
  const step = STEPS[n - 1];
  const prev = STEPS[n - 2];
  const next = STEPS[n];
  const { us, them, league, error, loading } = useMatch();
  const ready = us && them ? { us, them, league } : null;
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-5 px-4 pb-10 pt-16 sm:px-8 lg:pt-6">
      <header className="flex flex-col gap-4 rounded-[18px] px-6 py-5 text-white" style={{ background: step.gradient }}>
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold tracking-wide opacity-90">
              Step {n} of {STEPS.length} · {step.title}
            </span>
            <h1 className="font-display text-[28px] font-bold leading-tight tracking-tight sm:text-[30px]">{ready ? title(ready) : step.title}</h1>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {actions}
            {n !== 8 && (
              <Link
                href="/coach"
                className="flex items-center gap-1.5 rounded-lg border border-white/45 bg-white/15 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-white/25"
              >
                <Icon name="spark" size={16} /> Ask Coach AI about this
              </Link>
            )}
          </div>
        </div>
        <div className="flex max-w-[420px] gap-1.5" aria-label={`Step ${n} of ${STEPS.length}`}>
          {STEPS.map((s) => (
            <span key={s.n} className="h-1.5 flex-1 rounded-full" style={{ background: s.n <= n ? "#fff" : "rgba(255,255,255,0.3)" }} />
          ))}
        </div>
      </header>
      {error === "missing" ? (
        <MissingData />
      ) : error ? (
        <div className="rounded-xl bg-rose-50 p-4 text-rose-800">Could not load data: {error}</div>
      ) : !ready || loading ? (
        <Loading />
      ) : (
        children(ready)
      )}
      <nav aria-label="Step navigation" className="flex flex-wrap justify-between gap-3 pt-1">
        {prev ? (
          <Link href={prev.href} className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold hover:bg-slate-50">
            <Icon name="back" size={16} /> Step {prev.n}: {prev.title}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={next.href} className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white" style={{ background: next.color }}>
            Next, step {next.n}: {next.title} <Icon name="arrow" size={16} />
          </Link>
        )}
      </nav>
    </div>
  );
}

function Loading() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-44 animate-pulse rounded-2xl bg-white" />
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
      <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 text-sm text-slate-100">
        {`git clone https://github.com/cloud9esports/stl-hackathon-2026-grid-starter ../stl-hackathon-2026-grid-starter
pip install -r pipeline/requirements.txt
npm run pipeline`}
      </pre>
    </div>
  );
}

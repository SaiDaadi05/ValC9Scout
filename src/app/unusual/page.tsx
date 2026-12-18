"use client";

import { useMemo, useState } from "react";
import { StepPage } from "@/components/StepPage";
import { Card, Chip, SectionTitle, Segmented } from "@/components/ui";
import { adviceFor, deviations, type Deviation } from "@/lib/insights";
import { fmtMetric } from "@/lib/format";
import type { League, TeamProfile } from "@/lib/types";

const THEM = "#DB2777";
const US = "#0284C7";
const GROUPS = ["All", "Rounds", "Duels", "Tempo", "Economy", "Utility", "Operator"] as const;

export default function UnusualPage() {
  return (
    <StepPage n={6} title={({ them }) => `What's unusual about ${them.team.name}`}>
      {({ them, us, league }) => <Unusual them={them} us={us} league={league} />}
    </StepPage>
  );
}

function RangeRow({ d, league, usName, themName }: { d: Deviation; league: League; usName: string; themName: string }) {
  const base = league.metrics[d.key];
  const lo = Math.min(base.min, d.value, d.us ?? d.value);
  const hi = Math.max(base.max, d.value, d.us ?? d.value);
  const x = (v: number) => ((v - lo) / (hi - lo || 1)) * 100;
  const strong = Math.abs(d.z) >= 1.5;
  return (
    <div className="grid items-center gap-x-4 gap-y-1 border-b border-slate-100 py-3 last:border-0 md:grid-cols-[240px_1fr_260px]">
      <div className="flex flex-col">
        <span className="font-semibold">{d.label}</span>
        <span className="text-xs text-slate-500">
          Rank {d.rank} of {d.of} · {d.z > 0 ? "+" : ""}
          {d.z.toFixed(1)} SD
        </span>
      </div>
      <div className="relative h-10">
        <div className="absolute left-0 right-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-slate-200" />
        <div className="absolute top-1/2 h-4 w-0.5 -translate-y-1/2 bg-slate-500" style={{ left: `${x(base.mean)}%` }} title={`League average ${fmtMetric(base.mean, d.kind)}`} />
        {d.us !== null && (
          <div className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow" style={{ left: `${x(d.us)}%`, background: US }} title={`${usName} ${fmtMetric(d.us, d.kind)}`} />
        )}
        <div
          className="absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white text-[10px] font-bold text-white shadow"
          style={{ left: `${x(d.value)}%`, background: THEM, width: 20, height: 20 }}
          title={`${themName} ${fmtMetric(d.value, d.kind)}`}
        />
        <span className="absolute -bottom-1 text-[10px] text-slate-400" style={{ left: 0 }}>
          {fmtMetric(lo, d.kind)}
        </span>
        <span className="absolute -bottom-1 right-0 text-[10px] text-slate-400">{fmtMetric(hi, d.kind)}</span>
      </div>
      <div className="flex flex-col gap-1">
        <span className="tabular-nums text-[13px]">
          <b style={{ color: THEM }}>{fmtMetric(d.value, d.kind)}</b> <span className="text-slate-400">vs league</span> {fmtMetric(d.mean, d.kind)}
          {d.us !== null && (
            <>
              {" "}
              <span className="text-slate-400">· us</span> <b style={{ color: US }}>{fmtMetric(d.us, d.kind)}</b>
            </>
          )}
        </span>
        {strong && <span className="text-xs leading-snug text-slate-600">{adviceFor(d)}</span>}
      </div>
    </div>
  );
}

function Unusual({ them, us, league }: { them: TeamProfile; us: TeamProfile; league: League | undefined }) {
  const [group, setGroup] = useState<(typeof GROUPS)[number]>("All");
  const devs = useMemo(() => deviations(them, league, us), [them, league, us]);
  if (!league) return <Card>League baseline not available.</Card>;
  const shown = devs.filter((d) => group === "All" || d.group === group);
  const top = devs.filter((d) => Math.abs(d.z) >= 1.2).slice(0, 4);
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {top.map((d) => (
          <Card key={d.key} accent={d.z > 0 ? THEM : "#7C3AED"}>
            <Chip color={THEM} tint="#FDF2F8">
              {d.group}
            </Chip>
            <span className="font-display text-3xl font-bold" style={{ color: THEM }}>
              {fmtMetric(d.value, d.kind)}
            </span>
            <span className="font-semibold">{d.label}</span>
            <span className="text-[13px] text-slate-600">
              {d.z > 0 ? `Higher than ${d.of - d.rank} of ${d.of - 1} other teams.` : `Lower than ${d.rank - 1} of ${d.of - 1} other teams.`} {adviceFor(d)}
            </span>
          </Card>
        ))}
      </div>
      <Card>
        <SectionTitle
          color={THEM}
          sub={`${league.teams.length} teams with ${"≥"}6 maps in the ${league.circuit === "vct" ? "VCT" : "Game Changers"} data`}
          right={<Segmented value={group} onChange={setGroup} color={THEM} options={GROUPS.map((g) => ({ value: g, label: g }))} />}
        >
          Them vs league vs us
        </SectionTitle>
        <div className="flex flex-wrap gap-4 text-xs text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-full" style={{ background: THEM }} /> {them.team.name}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full" style={{ background: US }} /> {us.team.name}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3.5 w-0.5 bg-slate-500" /> League average
          </span>
          <span>Bar spans the lowest to highest team. Sorted by how unusual they are.</span>
        </div>
        <div>
          {shown.map((d) => (
            <RangeRow key={d.key} d={d} league={league} usName={us.team.name} themName={them.team.name} />
          ))}
        </div>
      </Card>
    </>
  );
}

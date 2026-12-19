"use client";

import { Page } from "@/components/Page";
import { Bar, Callout, Card, Chip, SectionTitle } from "@/components/ui";
import { agentColor, AGENT_ROLE, num, pct, SLOT_KEY, title } from "@/lib/format";
import type { League, Player, TeamProfile } from "@/lib/types";
import type { Scope } from "@/lib/filters";
import { playersInScope } from "@/lib/players";
import { useMemo } from "react";

const SKY = "#38BDF8";

export default function PlayersPage() {
  return (
    <Page href="/players" title={({ them }) => `${them.team.name} players to watch`}>
      {({ them, league, scope }) => <Players them={them} league={league} scope={scope} />}
    </Page>
  );
}

function pctLabel(p: number) {
  if (p >= 0.5) return `Top ${Math.max(1, Math.round((1 - p) * 100))}% of league`;
  return `Bottom ${Math.max(1, Math.round(p * 100))}% of league`;
}

function role(p: Player) {
  return AGENT_ROLE[p.agents[0]?.agent ?? ""] ?? "Flex";
}

function scoutNote(p: Player, team: Player[]): string {
  const maxFk = Math.max(...team.map((x) => x.fkpr));
  const maxKpr = Math.max(...team.map((x) => x.kpr));
  if (p.op.rounds >= 20) return `Main Operator player (${p.op.rounds} rounds, ${p.op.kills} OP kills). Clear their angles with utility before peeking.`;
  if (p.fkpr === maxFk) return `Takes the most opening duels (${p.fk} opening kills vs ${p.fd} opening deaths). Expect early contact from them.`;
  if (p.kpr === maxKpr) return `Top fragger at ${p.kpr.toFixed(2)} kills per round. Deny them easy trades.`;
  if (p.clutch >= 20 && p.clutchW / p.clutch > 0.2) return `Dangerous in clutches: won ${p.clutchW} of ${p.clutch}. Play late rounds in pairs.`;
  if (p.utilPr >= 4) return `Utility engine at ${p.utilPr.toFixed(1)} casts per round. Killing them early takes away their team's setup.`;
  if (p.traded > 0.3) return `Often traded when they die (${pct(p.traded)}). They play close to teammates.`;
  return `Steady ${role(p).toLowerCase()} with ${p.kast ? pct(p.kast) : "–"} KAST.`;
}

function percentile(dist: number[] | undefined, v: number) {
  if (!dist || !dist.length) return null;
  let n = 0;
  for (const x of dist) if (x <= v) n++;
  return n / dist.length;
}

function Players({ them, league, scope }: { them: TeamProfile; league: League | undefined; scope: Scope }) {
  const all = useMemo(() => playersInScope(them, scope), [them, scope]);
  const ps = all.slice(0, 6);
  const max = (k: (p: Player) => number) => Math.max(...ps.map(k), 0.0001);
  const rows: { key: string; label: string; get: (p: Player) => number; fmt: (v: number) => string; color: string }[] = [
    { key: "kpr", label: "Kills / rd", get: (p) => p.kpr, fmt: (v) => v.toFixed(2), color: "#4ADE80" },
    { key: "adr", label: "Damage / rd", get: (p) => p.adr, fmt: (v) => v.toFixed(0), color: "#0EA5E9" },
    { key: "kast", label: "KAST", get: (p) => p.kast, fmt: (v) => pct(v), color: "#818CF8" },
    { key: "hs", label: "Headshot %", get: (p) => p.hs, fmt: (v) => pct(v), color: "#F472B6" },
    { key: "fkpr", label: "First kills / rd", get: (p) => p.fkpr, fmt: (v) => v.toFixed(2), color: "#F59E0B" },
    { key: "fdpr", label: "First deaths / rd", get: (p) => p.fdpr, fmt: (v) => v.toFixed(2), color: "#EF4444" },
    { key: "utilPr", label: "Utility / rd", get: (p) => p.utilPr, fmt: (v) => v.toFixed(1), color: "#A855F7" },
  ];
  // league percentiles are season-wide, so they only apply when no filter narrows the rounds
  const dist = scope.narrowed ? undefined : league?.players;
  return (
    <>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {ps.map((p) => {
          const main = p.agents[0]?.agent;
          const c = agentColor(main);
          return (
            <Card key={p.id} accent={c}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col">
                  <span className="font-display text-2xl font-bold">{p.name}</span>
                  <span className="text-[13px] text-slate-500">
                    {role(p)} · {p.rounds} rounds
                  </span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="font-display text-3xl font-bold tabular-nums" style={{ color: c }}>
                    {num(p.kd, 2)}
                  </span>
                  <span className="text-xs text-slate-500">K/D</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {p.agents.slice(0, 4).map((a) => (
                  <Chip key={a.agent} color="#fff" tint={agentColor(a.agent)}>
                    {title(a.agent)} {pct(a.rounds / p.rounds)}
                  </Chip>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
                {rows.map((r) => {
                  const pc = percentile(dist?.[r.key], r.get(p));
                  return (
                    <div key={r.label} className="flex flex-col gap-0.5" title={pc !== null ? `Higher than ${pct(pc)} of league players` : undefined}>
                      <span className="flex justify-between text-slate-500">
                        {r.label} <b className="text-slate-900 tabular-nums">{r.fmt(r.get(p))}</b>
                      </span>
                      <Bar value={pc ?? r.get(p)} max={pc !== null ? 1 : max(r.get)} color={r.color} width="100%" height={6} />
                      {pc !== null && <span className="text-[10px] text-slate-400">{pctLabel(pc)}</span>}
                    </div>
                  );
                })}
                <div className="flex flex-col gap-0.5">
                  <span className="flex justify-between text-slate-500">
                    Clutches won <b className="text-slate-900 tabular-nums">{p.clutchW}/{p.clutch}</b>
                  </span>
                  <span className="flex justify-between text-slate-500">
                    Multi-kill rounds <b className="text-slate-900 tabular-nums">{p.mk}</b>
                  </span>
                </div>
              </div>
              <span className="text-[11px] text-slate-400">{dist ? `Bars show where they rank among ${dist.kpr?.length ?? 0} league players with 150+ rounds.` : "Bars compare the five players in these rounds."}</span>
              {p.op.rounds >= 3 && (
                <div className="flex items-center justify-between rounded-xl bg-rose-50 px-3 py-2 text-[13px]">
                  <span className="font-semibold text-rose-700">Operator</span>
                  <span className="tabular-nums text-rose-900">
                    {p.op.rounds} rds ({pct(p.op.rate)}) · {p.op.kills} kills · {p.op.fk} opening
                  </span>
                </div>
              )}
              <div className="flex flex-col gap-1 text-[13px]">
                <span className="font-semibold">Go-to utility</span>
                {p.abilities.slice(0, 3).map((a) => (
                  <span key={a.agent + a.ability + a.slot} className="flex justify-between">
                    <span>
                      <b style={{ color: agentColor(a.agent) }}>{SLOT_KEY[a.slot]}</b> {title(a.ability)} <span className="text-slate-400">{title(a.agent)}</span>
                    </span>
                    <span className="tabular-nums text-slate-500">{(a.casts / p.rounds).toFixed(2)}/rd</span>
                  </span>
                ))}
              </div>
              <Callout color={c} tint="#1A2438">
                {scoutNote(p, ps)}
              </Callout>
            </Card>
          );
        })}
      </div>
      <Card>
        <SectionTitle color={SKY} sub="all core players, sortable at a glance">
          Side by side
        </SectionTitle>
        <div className="overflow-x-auto">
          <table className="t min-w-[860px]">
            <thead>
              <tr>
                <th>Player</th>
                <th>Main agent</th>
                <th>KPR</th>
                <th>ADR</th>
                <th>K/D</th>
                <th>KAST</th>
                <th>HS%</th>
                <th>Opening K–D</th>
                <th>Traded</th>
                <th>Clutch</th>
                <th>3k+ rounds</th>
                <th>Ability dmg / rd</th>
              </tr>
            </thead>
            <tbody>
              {all.map((p) => (
                <tr key={p.id}>
                  <th className="font-semibold">{p.name}</th>
                  <td style={{ color: agentColor(p.agents[0]?.agent) }} className="font-semibold">
                    {title(p.agents[0]?.agent)}
                  </td>
                  <td className="tabular-nums">{num(p.kpr, 2)}</td>
                  <td className="tabular-nums">{num(p.adr, 0)}</td>
                  <td className="tabular-nums">{num(p.kd, 2)}</td>
                  <td className="tabular-nums">{pct(p.kast)}</td>
                  <td className="tabular-nums">{pct(p.hs)}</td>
                  <td className="tabular-nums">
                    {p.fk}–{p.fd}
                  </td>
                  <td className="tabular-nums">{pct(p.traded)}</td>
                  <td className="tabular-nums">
                    {p.clutchW}/{p.clutch}
                  </td>
                  <td className="tabular-nums">{p.mk3}</td>
                  <td className="tabular-nums">{num(p.abilDmgPr, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <span className="text-xs text-slate-500">KAST here counts rounds with a kill, survival or a trade (assists are not in the data feed).</span>
      </Card>
    </>
  );
}

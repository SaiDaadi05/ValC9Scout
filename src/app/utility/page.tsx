"use client";

import { useMemo, useState } from "react";
import { Page } from "@/components/Page";
import { MapCanvas, type Line } from "@/components/MapCanvas";
import { Bar, Card, MiniBars, SectionTitle, Stacked, Stat } from "@/components/ui";
import { ACCENT, num, pct, SLOT_KEY, SLOT_ORDER, title } from "@/lib/format";
import type { AbilityRow, League, TeamProfile } from "@/lib/types";
import type { Scope } from "@/lib/filters";
import { abilitiesInScope, agentPoolInScope } from "@/lib/abilities";
import { AbilityName, AgentName, useIcons } from "@/lib/icons";

const TIME_LABELS = ["Buy", "0-10", "10-20", "20-30", "30-45", "45-60", "60-80", "80-100", "100+"];
const SITU_COLOR: Record<string, string> = { "Execute / entry": "#38BDF8", "Post-plant": "#0284C7", "Site hold": "#64748B", Retake: "#CBD5E1" };

export default function UtilityPage() {
  return (
    <Page href="/utility" title={({ them }) => `${them.team.name} utility lab`}>
      {({ them, us, league, scope, usScope }) => <Lab them={them} us={us} league={league} scope={scope} usScope={usScope} />}
    </Page>
  );
}

function perRound(rounds: Scope["rounds"], side: "attacker" | "defender", key: "util" | "ult") {
  const rs = rounds.filter((r) => r.side === side);
  return rs.length ? rs.reduce((a, r) => a + r[key], 0) / rs.length : null;
}

function Lab({ them, us, league, scope, usScope }: { them: TeamProfile; us: TeamProfile; league: League | undefined; scope: Scope; usScope: Scope }) {
  const all = useMemo(() => abilitiesInScope(them, scope), [them, scope]);
  const pool = useMemo(() => agentPoolInScope(them, scope), [them, scope]);
  const agents = pool.filter((a) => a.maps >= (scope.games.length > 8 ? 2 : 1));
  const [agentSel, setAgent] = useState<string | null>(null);
  const agent = agents.find((a) => a.agent === agentSel)?.agent ?? agents[0]?.agent ?? "";
  const rows = all.filter((a) => a.agent === agent).sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot));
  const [abil, setAbil] = useState<string | null>(null);
  const sel = rows.find((r) => r.ability === abil) ?? rows[0];
  const mapsForAgent = (() => {
    const c = new Map<string, number>();
    for (const [m, sp] of Object.entries(them.spatial)) {
      if (scope.map && m !== scope.map) continue;
      const n = sp.casts.filter((x) => x[5] === agent && scope.roundOk(x[9]) && scope.playerOk(x[6])).length;
      if (n) c.set(m, n);
    }
    return [...c.entries()].sort((a, b) => b[1] - a[1]);
  })();
  const [mapSel, setMapSel] = useState<string | null>(null);
  const map = mapsForAgent.find(([m]) => m === mapSel)?.[0] ?? mapsForAgent[0]?.[0];
  const ults = all.filter((a) => a.slot === "ULTIMATE").sort((a, b) => b.casts - a.casts);
  // league per-round rates are season-wide, so only compare when nothing narrows the rounds
  const lgPer = (r: AbilityRow) => (scope.narrowed ? null : league?.abilityPerRound[`${r.agent}|${r.ability}|${r.slot}`] ?? null);
  const takeaways = (() => {
    const out: string[] = [];
    const withLg = rows.map((r) => ({ r, lg: lgPer(r) })).filter((x) => x.lg && x.r.casts >= 15);
    const hi = [...withLg].sort((a, b) => b.r.perRound / b.lg! - a.r.perRound / a.lg!)[0];
    if (hi && hi.r.perRound / hi.lg! > 1.15) out.push(`They use ${title(hi.r.ability)} ${pct(hi.r.perRound / hi.lg! - 1)} more than the average ${title(agent)}.`);
    const lo = [...withLg].sort((a, b) => a.r.perRound / a.lg! - b.r.perRound / b.lg!)[0];
    if (lo && lo !== hi && lo.r.perRound / lo.lg! < 0.85) out.push(`${title(lo.r.ability)} is used ${pct(1 - lo.r.perRound / lo.lg!)} less than the league average.`);
    const entry = [...rows].filter((r) => r.casts >= 15).sort((a, b) => b.preContact / b.casts - a.preContact / a.casts)[0];
    if (entry && entry.preContact / entry.casts > 0.6) out.push(`${pct(entry.preContact / entry.casts)} of ${title(entry.ability)} casts come before the first kill: it is how they open the round.`);
    const pp = [...rows].filter((r) => r.casts >= 15).sort((a, b) => b.postPlant / b.casts - a.postPlant / a.casts)[0];
    if (pp && pp.postPlant / pp.casts > 0.25) out.push(`${title(pp.ability)} is saved for after the plant ${pct(pp.postPlant / pp.casts)} of the time. Expect it on retakes.`);
    if (sel?.zones) {
      const z = Object.entries(sel.zones).sort((a, b) => b[1] - a[1])[0];
      if (z) out.push(`Most ${title(sel.ability)} casts land in ${z[0]}.`);
    }
    return out.slice(0, 3);
  })();
  const carriers = useMemo(() => {
    const per = new Map<string, { rounds: number; util: number; ult: number; abil: Map<number, number> }>();
    for (const r of scope.rounds)
      for (const line of r.ps ?? []) {
        if (!scope.playerOk(line[0])) continue;
        const x = per.get(line[0]) ?? { rounds: 0, util: 0, ult: 0, abil: new Map() };
        x.rounds++;
        x.util += line[10];
        x.ult += line[11];
        per.set(line[0], x);
      }
    for (const [ri, pid, k] of them.castLog ?? []) {
      if (!scope.okRound[ri]) continue;
      const x = per.get(pid);
      if (x) x.abil.set(k, (x.abil.get(k) ?? 0) + 1);
    }
    return them.core
      .filter((pid) => (per.get(pid)?.rounds ?? 0) > 0)
      .map((pid) => {
        const x = per.get(pid)!;
        const abil = [...x.abil.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => {
          const [ag, ab, slot] = them.castKeys![k];
          return { agent: ag, ability: ab, slot, casts: n };
        });
        return { id: pid, name: them.names[pid], rounds: x.rounds, utilPr: x.util / x.rounds, ultPr: x.ult / x.rounds, abilities: abil };
      })
      .sort((a, b) => b.utilPr - a.utilPr);
  }, [them, scope]);
  const selAbility = sel?.ability;
  const icons = useIcons();
  const castPts = (() => {
    if (!map || !selAbility) return { pts: [], lines: [] as Line[] };
    const cs = them.spatial[map].casts.filter((c) => c[5] === agent && c[4] === selAbility && scope.roundOk(c[9]) && scope.playerOk(c[6]));
    const lines: Line[] = cs.slice(0, 220).filter((c) => c[8]).map((c) => ({ a: [c[0], c[1]] as [number, number], b: [c[0] + c[8]![0] * 0.045, c[1] + c[8]![1] * 0.045] as [number, number], color: c[3] === 0 ? ACCENT : "#94A3B8", width: 2, arrow: true }));
    const icon = icons.ability(selAbility)?.src;
    const big = icon && cs.length <= 160;
    return { pts: cs.map((c) => ({ u: c[0], v: c[1], r: big ? 11 : 5, icon: big ? icon : undefined, color: c[3] === 0 ? ACCENT : "#94A3B8", title: `${them.names[c[6]] ?? ""} ${c[2]}s` })), lines };
  })();

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Stat label="Utility / attack round" value={num(perRound(scope.rounds, "attacker", "util"))} sub={`League ${num(league?.metrics.util_atk?.mean)} · ${us.team.name} ${num(perRound(usScope.rounds, "attacker", "util"))}`} />
        <Stat label="Utility / defense round" value={num(perRound(scope.rounds, "defender", "util"))} sub={`League ${num(league?.metrics.util_def?.mean)} · ${us.team.name} ${num(perRound(usScope.rounds, "defender", "util"))}`} />
        <Stat label="Ultimates per map" value={num(scope.narrowed ? null : them.metrics.ult_per_map)} sub={`League ${num(league?.metrics.ult_per_map?.mean)}`} />
        <Stat label="Ult orbs per map" value={num(scope.narrowed ? null : them.metrics.orbs_per_map)} sub={`League ${num(league?.metrics.orbs_per_map?.mean)}`} />
        <Stat label="Ability damage share" value={pct(scope.narrowed ? null : them.metrics.ability_dmg_share, 1)} sub={`League ${pct(league?.metrics.ability_dmg_share?.mean, 1)}`} />
      </div>

      <Card>
        <SectionTitle sub="Pick an agent. The number is maps played on it.">Pick an agent</SectionTitle>
        <div className="flex flex-wrap gap-2">
          {agents.map((a) => {
            const on = a.agent === agent;
            return (
              <button
                key={a.agent}
                onClick={() => { setAgent(a.agent); setAbil(null); setMapSel(null); }}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors ${on ? "bg-sky-400 text-[#0B1120]" : "bg-canvas text-slate-600 hover:text-slate-900"}`}
              >
                <AgentName name={a.agent} size={20} /> <span className={on ? "text-[#0B1120]/60" : "text-slate-400"}>{a.maps}</span>
              </button>
            );
          })}
        </div>
      </Card>

      {takeaways.length > 0 && (
        <Card className="gap-2.5">
          <SectionTitle>What stands out on {title(agent)}</SectionTitle>
          <ul className="grid gap-2.5 md:grid-cols-3">
            {takeaways.map((t) => (
              <li key={t} className="flex gap-2.5 rounded-lg bg-canvas px-3 py-2.5 text-[13.5px] leading-snug text-slate-700">
                <span className="mt-[7px] h-1.5 w-1.5 flex-none rounded-full bg-sky-400" />
                {t}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card>
        <SectionTitle sub={`Uses per round on ${title(agent)}. Timing bins: ${TIME_LABELS.join(", ")} seconds. Click a row to map it.`}>{title(agent)} abilities</SectionTitle>
        <div className="overflow-x-auto">
          <table className="t min-w-[820px]">
            <thead>
              <tr>
                <th>Key</th>
                <th>Ability</th>
                <th title="Casts per round played on this agent">Uses / round</th>
                <th title="Compared with every player on this agent in the league">vs league</th>
                <th>Attack / defense</th>
                <th title="Share of casts before the first kill of the round">Before 1st kill</th>
                <th title="When in the round it gets used, from buy phase to 100s+">When used</th>
                <th title="Round win % in rounds where it was used">Round win % when used</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const lg = lgPer(r);
                const d = lg ? r.perRound / lg - 1 : null;
                const on = sel?.ability === r.ability;
                return (
                  <tr key={r.ability + r.slot} onClick={() => setAbil(r.ability)} className={`cursor-pointer ${on ? "bg-slate-50" : ""}`}>
                    <td>
                      <span className={`flex h-7 w-7 items-center justify-center rounded-md font-semibold ${on ? "bg-sky-400 text-[#0B1120]" : "bg-slate-100 text-slate-700"}`}>
                        {SLOT_KEY[r.slot] ?? "?"}
                      </span>
                    </td>
                    <th className="font-semibold">
                      <AbilityName name={r.ability} size={20} />
                    </th>
                    <td className="font-semibold tabular-nums">{num(r.perRound, 2)}</td>
                    <td>
                      {d === null ? (
                        "–"
                      ) : (
                        <span className={`tabular-nums ${Math.abs(d) < 0.12 ? "text-slate-400" : "text-slate-900"}`} title={`League ${num(lg, 2)}`}>
                          {d > 0 ? "+" : ""}
                          {(d * 100).toFixed(0)}%
                        </span>
                      )}
                    </td>
                    <td className="tabular-nums">
                      {num(r.atkPerRound, 2)} <span className="text-slate-400">/</span> {num(r.defPerRound, 2)}
                    </td>
                    <td className="tabular-nums">{pct(r.preContact / r.casts)}</td>
                    <td className="w-[230px]">
                      <MiniBars values={r.time} color={on ? ACCENT : "#64748B"} height={26} />
                    </td>
                    <td className="tabular-nums">{pct(r.usedWon / Math.max(1, r.usedRounds))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,1fr)]">
        <Card>
          <SectionTitle sub="Arrows show aim. Blue is attack, gray is defense.">{sel ? <>Where they use <AbilityName name={sel.ability} size={18} /></> : "Where they use it"}</SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {mapsForAgent.map(([m, n]) => (
              <button key={m} onClick={() => setMapSel(m)} className={`rounded-md px-2.5 py-1 text-xs font-medium ${m === map ? "bg-slate-200 text-slate-950" : "bg-canvas text-slate-500"}`}>
                {title(m)} {n}
              </button>
            ))}
          </div>
          {map ? <MapCanvas map={map} layers={[{ id: "c", kind: "dots", points: castPts.pts, color: ACCENT, opacity: 0.75 }]} lines={castPts.lines} /> : <div className="text-slate-500">No positions.</div>}
        </Card>
        <div className="flex flex-col gap-5">
          {sel && (
            <Card>
              <SectionTitle>Zones</SectionTitle>
              {Object.entries(sel.zones).map(([z, n]) => (
                <div key={z} className="grid grid-cols-[110px_1fr] items-center gap-2 text-[13px]">
                  <span className="font-semibold">{z}</span>
                  <Bar value={n} max={Math.max(...Object.values(sel.zones))} color={ACCENT} width="100%" label={n} />
                </div>
              ))}
            </Card>
          )}
          <Card>
            <SectionTitle>Ultimates</SectionTitle>
            {ults.slice(0, 8).map((u) => {
              const parts = Object.entries(u.situ).map(([k, v]) => ({ label: k, value: v, color: SITU_COLOR[k] ?? "#94A3B8" }));
              return (
                <div key={u.agent + u.ability + u.slot} className="flex flex-col gap-1">
                  <div className="flex items-baseline justify-between text-[13px]">
                    <span>
                      <AgentName name={u.agent} size={18} hideName /> <AbilityName name={u.ability} size={16} />
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      {u.casts} · {pct(u.usedWon / Math.max(1, u.usedRounds))} won
                    </span>
                  </div>
                  <Stacked parts={parts} />
                </div>
              );
            })}
            <div className="flex flex-wrap gap-3 text-xs text-slate-500">
              {Object.entries(SITU_COLOR).map(([k, c]) => (
                <span key={k} className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
                  {k}
                </span>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <SectionTitle>Who carries the utility</SectionTitle>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {carriers.slice(0, 6).map((p) => (
            <div key={p.id} className="flex flex-col gap-2 rounded-lg bg-canvas p-3">
              <div className="flex items-baseline justify-between">
                <span className="font-semibold">{p.name}</span>
                <span className="text-[12.5px] text-slate-400">{num(p.utilPr, 1)} per round</span>
              </div>
              {p.abilities.slice(0, 4).map((a) => (
                <div key={a.agent + a.ability + a.slot} className="grid grid-cols-[1fr_110px] items-center gap-2 text-[13px]">
                  <span className="truncate">
                    <span className="mr-1 text-slate-400">{SLOT_KEY[a.slot]}</span>
                    <AbilityName name={a.ability} size={16} />
                  </span>
                  <Bar value={a.casts} max={p.abilities[0].casts} color={ACCENT} width={60} label={a.casts} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}

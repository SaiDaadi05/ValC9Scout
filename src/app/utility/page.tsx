"use client";

import { useMemo, useState } from "react";
import { StepPage } from "@/components/StepPage";
import { MapCanvas, type Line } from "@/components/MapCanvas";
import { Bar, Card, Chip, MiniBars, SectionTitle, Segmented, Stacked, Stat } from "@/components/ui";
import { agentColor, AGENT_ROLE, num, pct, SLOT_KEY, SLOT_ORDER, title } from "@/lib/format";
import type { AbilityRow, League, TeamProfile } from "@/lib/types";

const TIME_LABELS = ["Buy", "0-10", "10-20", "20-30", "30-45", "45-60", "60-80", "80-100", "100+"];
const SITU_COLOR: Record<string, string> = { "Execute / entry": "#EA580C", "Post-plant": "#7C3AED", "Site hold": "#2563EB", Retake: "#0891B2" };

export default function UtilityPage() {
  return (
    <StepPage n={3} title={({ them }) => `${them.team.name} utility lab`}>
      {({ them, us, league }) => <Lab them={them} us={us} league={league} />}
    </StepPage>
  );
}

function Lab({ them, us, league }: { them: TeamProfile; us: TeamProfile; league: League | undefined }) {
  const agents = them.agentPool.filter((a) => a.maps >= 2);
  const [agent, setAgent] = useState(agents[0]?.agent ?? "");
  const [side, setSide] = useState<"both" | "attacker" | "defender">("both");
  const rows = them.abilities.filter((a) => a.agent === agent).sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot));
  const [abil, setAbil] = useState<string | null>(null);
  const sel = rows.find((r) => r.ability === abil) ?? rows[0];
  const mapsForAgent = useMemo(() => {
    const c = new Map<string, number>();
    for (const [m, sp] of Object.entries(them.spatial)) {
      const n = sp.casts.filter((x) => x[5] === agent).length;
      if (n) c.set(m, n);
    }
    return [...c.entries()].sort((a, b) => b[1] - a[1]);
  }, [them, agent]);
  const [mapSel, setMapSel] = useState<string | null>(null);
  const map = mapsForAgent.find(([m]) => m === mapSel)?.[0] ?? mapsForAgent[0]?.[0];
  const ults = them.abilities.filter((a) => a.slot === "ULTIMATE").sort((a, b) => b.casts - a.casts);
  const lgPer = (r: AbilityRow) => league?.abilityPerRound[`${r.agent}|${r.ability}|${r.slot}`] ?? null;
  const selAbility = sel?.ability;
  const castPts = (() => {
    if (!map || !selAbility) return { pts: [], lines: [] as Line[] };
    const cs = them.spatial[map].casts.filter((c) => c[5] === agent && c[4] === selAbility && (side === "both" || (side === "attacker" ? c[3] === 0 : c[3] === 1)));
    const lines: Line[] = cs.slice(0, 220).filter((c) => c[8]).map((c) => ({ a: [c[0], c[1]] as [number, number], b: [c[0] + c[8]![0] * 0.045, c[1] + c[8]![1] * 0.045] as [number, number], color: c[3] === 0 ? "#EA580C" : "#2563EB", width: 2, arrow: true }));
    return { pts: cs.map((c) => ({ u: c[0], v: c[1], r: 5, color: c[3] === 0 ? "#EA580C" : "#2563EB", title: `${them.names[c[6]] ?? ""} ${c[2]}s` })), lines };
  })();

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Stat label="Utility per attack round" value={num(them.metrics.util_atk)} sub={`league ${num(league?.metrics.util_atk?.mean)} · ${us.team.name} ${num(us.metrics.util_atk)}`} color="#7E22CE" />
        <Stat label="Utility per defense round" value={num(them.metrics.util_def)} sub={`league ${num(league?.metrics.util_def?.mean)} · ${us.team.name} ${num(us.metrics.util_def)}`} color="#7E22CE" />
        <Stat label="Ultimates per map" value={num(them.metrics.ult_per_map)} sub={`league ${num(league?.metrics.ult_per_map?.mean)}`} color="#C026D3" />
        <Stat label="Ult orbs per map" value={num(them.metrics.orbs_per_map)} sub={`league ${num(league?.metrics.orbs_per_map?.mean)}`} color="#C026D3" />
        <Stat label="Damage from abilities" value={pct(them.metrics.ability_dmg_share, 1)} sub={`league ${pct(league?.metrics.ability_dmg_share?.mean, 1)}`} color="#DB2777" />
      </div>

      <Card>
        <SectionTitle color="#A855F7" sub="pick an agent to see how this team uses every ability">
          Agent pool
        </SectionTitle>
        <div className="flex flex-wrap gap-2">
          {agents.map((a) => {
            const on = a.agent === agent;
            return (
              <button
                key={a.agent}
                onClick={() => { setAgent(a.agent); setAbil(null); setMapSel(null); }}
                className="flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors"
                style={on ? { background: agentColor(a.agent), borderColor: agentColor(a.agent), color: "#fff" } : { borderColor: "#E2E8F0" }}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: on ? "#fff" : agentColor(a.agent) }} />
                {title(a.agent)} <span className={on ? "text-white/80" : "text-slate-400"}>{a.maps}</span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-slate-500">
          {["Duelist", "Initiator", "Controller", "Sentinel"].map((r) => (
            <span key={r} className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: agentColor(Object.keys(AGENT_ROLE).find((k) => AGENT_ROLE[k] === r)) }} /> {r}
            </span>
          ))}
          <span>Number = maps played on the agent.</span>
        </div>
      </Card>

      <Card>
        <SectionTitle color="#A855F7" sub={`${title(agent)}: usage per round on the agent, compared with every ${title(agent)} in the league`}>
          Ability breakdown
        </SectionTitle>
        <div className="overflow-x-auto">
          <table className="t min-w-[980px]">
            <thead>
              <tr>
                <th>Key</th>
                <th>Ability</th>
                <th>Per round</th>
                <th>vs league</th>
                <th>Attack / defense</th>
                <th title="Share of casts before the first kill of the round">Before first kill</th>
                <th>After plant</th>
                <th>When in the round (seconds)</th>
                <th>Round win % when used</th>
                <th>Damage / kills</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const lg = lgPer(r);
                const d = lg ? r.perRound / lg - 1 : null;
                const on = sel?.ability === r.ability;
                return (
                  <tr key={r.ability + r.slot} onClick={() => setAbil(r.ability)} className={`cursor-pointer ${on ? "bg-violet-50" : ""}`}>
                    <td>
                      <span className="flex h-7 w-7 items-center justify-center rounded-md font-display font-bold text-white" style={{ background: r.slot === "ULTIMATE" ? "#C026D3" : agentColor(agent) }}>
                        {SLOT_KEY[r.slot] ?? "?"}
                      </span>
                    </td>
                    <th className="font-semibold">{title(r.ability)}</th>
                    <td className="font-display text-base font-bold tabular-nums">{num(r.perRound, 2)}</td>
                    <td>
                      {d === null ? (
                        "–"
                      ) : (
                        <Chip color={Math.abs(d) < 0.12 ? "#475569" : d > 0 ? "#7E22CE" : "#B45309"} tint={Math.abs(d) < 0.12 ? "#F1F5F9" : d > 0 ? "#F3E8FF" : "#FEF3C7"}>
                          {d > 0 ? "+" : ""}
                          {(d * 100).toFixed(0)}% ({num(lg, 2)})
                        </Chip>
                      )}
                    </td>
                    <td className="tabular-nums">
                      <span className="text-orange-600">{num(r.atkPerRound, 2)}</span> / <span className="text-blue-600">{num(r.defPerRound, 2)}</span>
                    </td>
                    <td className="tabular-nums">{pct(r.preContact / r.casts)}</td>
                    <td className="tabular-nums">{pct(r.postPlant / r.casts)}</td>
                    <td className="w-[230px]">
                      <MiniBars values={r.time} color={r.slot === "ULTIMATE" ? "#C026D3" : agentColor(agent)} height={30} />
                    </td>
                    <td className="tabular-nums">{pct(r.usedWon / Math.max(1, r.usedRounds))}</td>
                    <td className="tabular-nums">
                      {r.dmg ? `${r.dmg.toLocaleString()} dmg` : "–"}
                      {r.kills ? ` · ${r.kills} kills` : ""}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <span className="text-xs text-slate-500">Timing bins: {TIME_LABELS.join(" · ")} seconds after barriers drop. Click a row to map it.</span>
      </Card>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,1fr)]">
        <Card>
          <SectionTitle
            color="#A855F7"
            sub={sel ? `${title(agent)} ${title(sel.ability)}, cast position and aim` : ""}
            right={<Segmented value={side} onChange={setSide} color="#7E22CE" options={[{ value: "both", label: "Both" }, { value: "attacker", label: "Attack" }, { value: "defender", label: "Defense" }]} />}
          >
            Where they use it
          </SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {mapsForAgent.map(([m, n]) => (
              <button key={m} onClick={() => setMapSel(m)} className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${m === map ? "bg-violet-600 text-white" : "bg-slate-100"}`}>
                {title(m)} {n}
              </button>
            ))}
          </div>
          {map ? <MapCanvas map={map} layers={[{ id: "c", kind: "dots", points: castPts.pts, color: "#7E22CE", opacity: 0.75 }]} lines={castPts.lines} /> : <div className="text-slate-500">No positions.</div>}
          <span className="text-xs text-slate-500">Orange = attack, blue = defense. Arrows show where the player was aiming when they cast.</span>
        </Card>
        <div className="flex flex-col gap-5">
          {sel && (
            <Card>
              <SectionTitle color="#A855F7">{title(sel.ability)} hot zones</SectionTitle>
              {Object.entries(sel.zones).map(([z, n]) => (
                <div key={z} className="grid grid-cols-[110px_1fr] items-center gap-2 text-[13px]">
                  <span className="font-semibold">{z}</span>
                  <Bar value={n} max={Math.max(...Object.values(sel.zones))} color={agentColor(agent)} width="100%" label={n} />
                </div>
              ))}
            </Card>
          )}
          <Card>
            <SectionTitle color="#C026D3" sub="when each ultimate gets used">
              Ultimate tracker
            </SectionTitle>
            {ults.slice(0, 8).map((u) => {
              const parts = Object.entries(u.situ).map(([k, v]) => ({ label: k, value: v, color: SITU_COLOR[k] ?? "#94A3B8" }));
              return (
                <div key={u.agent + u.ability} className="flex flex-col gap-1">
                  <div className="flex items-baseline justify-between text-[13px]">
                    <span>
                      <b style={{ color: agentColor(u.agent) }}>{title(u.agent)}</b> {title(u.ability)}
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      {u.casts} casts · won {pct(u.usedWon / Math.max(1, u.usedRounds))}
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
        <SectionTitle color="#A855F7" sub="utility casts per round and most-used abilities">
          Who carries the utility
        </SectionTitle>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {them.players.slice(0, 6).map((p) => (
            <div key={p.id} className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3">
              <div className="flex items-baseline justify-between">
                <span className="font-display text-base font-bold">{p.name}</span>
                <span className="text-[13px] text-slate-500">
                  {num(p.utilPr, 1)} per round · {num(p.ultPr * 10, 1)} ults / 10 rds
                </span>
              </div>
              {p.abilities.slice(0, 4).map((a) => (
                <div key={a.agent + a.ability} className="grid grid-cols-[1fr_110px] items-center gap-2 text-[13px]">
                  <span className="truncate">
                    <b style={{ color: agentColor(a.agent) }}>{SLOT_KEY[a.slot]}</b> {title(a.ability)} <span className="text-slate-400">{title(a.agent)}</span>
                  </span>
                  <Bar value={a.casts} max={p.abilities[0].casts} color={agentColor(a.agent)} width={60} label={a.casts} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}

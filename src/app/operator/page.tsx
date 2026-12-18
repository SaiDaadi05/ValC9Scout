"use client";

import { useMemo, useState } from "react";
import { StepPage } from "@/components/StepPage";
import { MapCanvas } from "@/components/MapCanvas";
import { Bar, Callout, Card, MiniBars, SectionTitle, Segmented, Stat } from "@/components/ui";
import { BUY_COLOR, BUY_LABEL, num, pct, title } from "@/lib/format";
import type { League, TeamProfile } from "@/lib/types";

const RED = "#E11D48";
const TIME_LABELS = ["Buy", "0-10", "10-20", "20-30", "30-45", "45-60", "60-80", "80-100", "100+"];

export default function OperatorPage() {
  return (
    <StepPage n={4} title={({ them }) => `${them.team.name} Operator report`}>
      {({ them, us, league }) => <Report them={them} us={us} league={league} />}
    </StepPage>
  );
}

function Report({ them, us, league }: { them: TeamProfile; us: TeamProfile; league: League | undefined }) {
  const op = them.operator;
  const maps = useMemo(
    () => Object.entries(them.spatial).map(([m, s]) => [m, s.op.length] as const).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]),
    [them],
  );
  const [mapSel, setMapSel] = useState<string | null>(null);
  const [side, setSide] = useState<"both" | "attacker" | "defender">("defender");
  const map = maps.find(([m]) => m === mapSel)?.[0] ?? maps[0]?.[0];
  const pts = useMemo(() => {
    if (!map) return [];
    return them.spatial[map].op
      .filter((o) => side === "both" || (side === "attacker" ? o[3] === 0 : o[3] === 1))
      .map((o) => ({ u: o[0], v: o[1], r: o[5] ? 8 : 9, color: o[5] ? RED : "#0F172A", ring: !o[5], title: `${them.names[o[4]] ?? ""}: ${o[5] ? "Operator kill" : "died holding the Operator"} at ${o[2]}s` }));
  }, [them, map, side]);
  const opRounds = them.rounds.filter((r) => r.op > 0);
  const opKills = op.holders.reduce((a, h) => a + h.kills, 0);
  const main = op.holders[0];
  const byMap = useMemo(() => {
    const m = new Map<string, { atk: [number, number]; def: [number, number] }>();
    for (const r of op.byMapSide) {
      const x = m.get(r.map) ?? { atk: [0, 0], def: [0, 0] };
      if (r.side === "attacker") x.atk = [r.rounds, r.op];
      else x.def = [r.rounds, r.op];
      m.set(r.map, x);
    }
    return [...m.entries()].sort((a, b) => b[1].def[1] + b[1].atk[1] - (a[1].def[1] + a[1].atk[1]));
  }, [op]);
  const lgDef = league?.metrics.op_rate_def;
  const tips: string[] = [];
  if (main && main.rounds >= 15) {
    tips.push(`${main.name} is the Operator player: ${main.rounds} rounds with it, ${main.kills} kills and ${main.fk} opening kills. Find out where they set up before you dry peek.`);
    const fkRate = main.fk / Math.max(1, main.rounds);
    if (fkRate > 0.18) tips.push(`${main.name} gets the opening kill in ${pct(fkRate)} of Operator rounds. Smoke or flash the long angles before taking space.`);
    if (main.deaths / Math.max(1, main.rounds) > 0.6) tips.push(`The Operator dies in ${pct(main.deaths / main.rounds)} of the rounds it is bought. Trade it with a fast swing and take it.`);
  }
  if (lgDef && them.metrics.op_rate_def !== null && them.metrics.op_rate_def! > lgDef.mean + lgDef.sd * 0.5)
    tips.push(`They bring an Operator on defense more than most teams (${pct(them.metrics.op_rate_def)} vs league ${pct(lgDef.mean)}).`);
  if (them.metrics.op_round_wr !== null && them.metrics.no_op_round_wr !== null) {
    const d = them.metrics.op_round_wr! - them.metrics.no_op_round_wr!;
    tips.push(
      d > 0.04
        ? `Full buys with an Operator win ${pct(them.metrics.op_round_wr)}, vs ${pct(them.metrics.no_op_round_wr)} without. Forcing the Operator out of their economy matters.`
        : `Their Operator rounds don't win more often (${pct(them.metrics.op_round_wr)} with vs ${pct(them.metrics.no_op_round_wr)} without).`,
    );
  }
  const eco = op.byBuy.eco ?? [0, 0];
  const half = op.byBuy.half ?? [0, 0];
  if (half[1] + eco[1] >= 3) tips.push(`They still buy the Operator on ${half[1] + eco[1]} low-buy rounds. Expect it even when their economy looks broken.`);

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Stat label="Rounds with an Operator, defense" value={pct(them.metrics.op_rate_def)} sub={`league ${pct(lgDef?.mean)} · ${us.team.name} ${pct(us.metrics.op_rate_def)}`} color={RED} />
        <Stat label="Rounds with an Operator, attack" value={pct(them.metrics.op_rate_atk)} sub={`league ${pct(league?.metrics.op_rate_atk?.mean)} · ${us.team.name} ${pct(us.metrics.op_rate_atk)}`} color={RED} />
        <Stat label="Full-buy win % with / without" value={`${pct(them.metrics.op_round_wr)} / ${pct(them.metrics.no_op_round_wr)}`} sub="their full buys only" color="#C2410C" />
        <Stat label="Operator kills per Operator round" value={num(opKills / Math.max(1, opRounds.length), 2)} sub={`${opKills} kills in ${opRounds.length} rounds`} color="#C2410C" />
        <Stat label="Their deaths to an enemy Operator" value={op.deathsToOp} sub={`enemy had an Operator in ${op.enemyOpRounds} rounds`} color="#334155" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(320px,1fr)]">
        <Card>
          <SectionTitle color="#F43F5E" sub="who buys it and what it does">
            Operator players
          </SectionTitle>
          <div className="overflow-x-auto">
            <table className="t min-w-[640px]">
              <thead>
                <tr>
                  <th>Player</th>
                  <th>Rounds</th>
                  <th>Attack / defense</th>
                  <th>OP kills</th>
                  <th>Kills per round</th>
                  <th>Opening kills</th>
                  <th>Deaths</th>
                  <th>Round win %</th>
                </tr>
              </thead>
              <tbody>
                {op.holders.map((h) => (
                  <tr key={h.id}>
                    <th className="font-semibold">{h.name}</th>
                    <td>
                      <Bar value={h.rounds} max={op.holders[0].rounds} color={RED} width={64} label={h.rounds} />
                    </td>
                    <td className="tabular-nums">
                      <span className="text-orange-600">{h.r_attacker ?? 0}</span> / <span className="text-blue-600">{h.r_defender ?? 0}</span>
                    </td>
                    <td className="font-semibold tabular-nums">{h.kills}</td>
                    <td className="tabular-nums">{num(h.kills / h.rounds, 2)}</td>
                    <td className="tabular-nums">{h.fk}</td>
                    <td className="tabular-nums">{h.deaths}</td>
                    <td className="tabular-nums">{pct(h.won / h.rounds)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!op.holders.length && <span className="text-slate-500">This team rarely buys the Operator.</span>}
        </Card>
        <Card accent={RED}>
          <SectionTitle color="#F43F5E">How to play against it</SectionTitle>
          {tips.map((t) => (
            <Callout key={t} color={RED} tint="#FFF1F2">
              {t}
            </Callout>
          ))}
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,1fr)]">
        <Card>
          <SectionTitle
            color="#F43F5E"
            sub="red dots are Operator kills, dark rings are where the Operator player died"
            right={<Segmented value={side} onChange={setSide} color={RED} options={[{ value: "defender", label: "Defense" }, { value: "attacker", label: "Attack" }, { value: "both", label: "Both" }]} />}
          >
            Operator angles
          </SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {maps.map(([m, n]) => (
              <button key={m} onClick={() => setMapSel(m)} className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${m === map ? "bg-rose-600 text-white" : "bg-slate-100"}`}>
                {title(m)} {n}
              </button>
            ))}
          </div>
          {map ? <MapCanvas map={map} layers={[{ id: "op", kind: "dots", points: pts, color: RED }]} /> : <div className="text-slate-500">No Operator events.</div>}
        </Card>
        <div className="flex flex-col gap-5">
          <Card>
            <SectionTitle color="#F43F5E" sub="share of rounds with an Operator bought">
              By map and side
            </SectionTitle>
            <table className="t">
              <thead>
                <tr>
                  <th>Map</th>
                  <th>Defense</th>
                  <th>Attack</th>
                </tr>
              </thead>
              <tbody>
                {byMap.map(([m, x]) => (
                  <tr key={m}>
                    <th className="font-semibold">{title(m)}</th>
                    <td>
                      <Bar value={x.def[1]} max={x.def[0]} color="#2563EB" width={70} label={pct(x.def[1] / Math.max(1, x.def[0]))} />
                    </td>
                    <td>
                      <Bar value={x.atk[1]} max={x.atk[0]} color="#EA580C" width={70} label={pct(x.atk[1] / Math.max(1, x.atk[0]))} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card>
            <SectionTitle color="#F43F5E">By their buy</SectionTitle>
            {(["pistol", "eco", "half", "full"] as const).map((b) => {
              const [n, o] = op.byBuy[b] ?? [0, 0];
              return (
                <div key={b} className="grid grid-cols-[80px_1fr] items-center gap-2 text-[13px]">
                  <span className="font-semibold">{BUY_LABEL[b]}</span>
                  <Bar value={o} max={Math.max(1, n)} color={BUY_COLOR[b]} width="100%" label={`${pct(o / Math.max(1, n))} (${o}/${n})`} />
                </div>
              );
            })}
          </Card>
          <Card>
            <SectionTitle color="#F43F5E" sub="seconds after barriers drop">
              When the Operator kills
            </SectionTitle>
            <MiniBars values={op.killsTime} labels={TIME_LABELS} color={RED} height={70} />
          </Card>
          <Card>
            <SectionTitle color="#F43F5E">Where it kills</SectionTitle>
            {op.killZones.slice(0, 8).map((z) => (
              <div key={z.side + z.zone} className="grid grid-cols-[1fr_auto] text-[13px]">
                <span>
                  <b style={{ color: z.side === "attacker" ? "#EA580C" : "#2563EB" }}>{z.side === "attacker" ? "ATK" : "DEF"}</b> {z.zone}
                </span>
                <span className="font-semibold tabular-nums">{z.n}</span>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </>
  );
}

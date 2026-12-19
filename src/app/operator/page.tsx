"use client";

import { useMemo, useState } from "react";
import { Page } from "@/components/Page";
import { MapCanvas } from "@/components/MapCanvas";
import { Bar, Callout, Card, MiniBars, SectionTitle, Stat } from "@/components/ui";
import { BUY_COLOR, BUY_LABEL, num, pct, title } from "@/lib/format";
import type { League, TeamProfile } from "@/lib/types";
import type { Scope } from "@/lib/filters";

const RED = "#FB7185";
const TIME_LABELS = ["Buy", "0-10", "10-20", "20-30", "30-45", "45-60", "60-80", "80-100", "100+"];

export default function OperatorPage() {
  return (
    <Page href="/operator" title={({ them }) => `${them.team.name} Operator report`}>
      {({ them, us, league, scope, usScope }) => <Report them={them} us={us} league={league} scope={scope} usScope={usScope} />}
    </Page>
  );
}

interface Holder {
  id: string;
  name: string;
  rounds: number;
  atk: number;
  def: number;
  won: number;
  kills: number;
  fk: number;
  deaths: number;
}

const TBINS = [0, 10, 20, 30, 45, 60, 80, 100];
const tbin = (t: number) => (t < 0 ? 0 : TBINS.filter((b) => b <= t).length);

function Report({ them, us, league, scope, usScope }: { them: TeamProfile; us: TeamProfile; league: League | undefined; scope: Scope; usScope: Scope }) {
  const R = scope.rounds;
  const maps = useMemo(
    () =>
      Object.entries(them.spatial)
        .filter(([m]) => !scope.map || m === scope.map)
        .map(([m, s]) => [m, s.op.filter((o) => scope.roundOk(o[6]) && scope.playerOk(o[4])).length] as const)
        .filter(([, n]) => n > 0)
        .sort((a, b) => b[1] - a[1]),
    [them, scope],
  );
  const [mapSel, setMapSel] = useState<string | null>(null);
  const map = maps.find(([m]) => m === mapSel)?.[0] ?? maps[0]?.[0];
  const pts = useMemo(() => {
    if (!map) return [];
    return them.spatial[map].op
      .filter((o) => scope.roundOk(o[6]) && scope.playerOk(o[4]))
      .map((o) => ({ u: o[0], v: o[1], r: o[5] ? 8 : 9, color: o[5] ? RED : "#F1F5F9", ring: !o[5], title: `${them.names[o[4]] ?? ""}: ${o[5] ? "Operator kill" : "died holding the Operator"} at ${o[2]}s` }));
  }, [them, map, scope]);
  const holders = useMemo(() => {
    const h = new Map<string, Holder>();
    for (const r of R) {
      const lines = new Map((r.ps ?? []).map((l) => [l[0], l]));
      for (const pid of r.oph ?? []) {
        if (!scope.playerOk(pid)) continue;
        const x = h.get(pid) ?? { id: pid, name: them.names[pid] ?? pid, rounds: 0, atk: 0, def: 0, won: 0, kills: 0, fk: 0, deaths: 0 };
        const l = lines.get(pid);
        x.rounds++;
        if (r.side === "attacker") x.atk++;
        else x.def++;
        x.won += r.won ? 1 : 0;
        x.kills += l?.[13] ?? 0;
        x.deaths += l?.[2] ?? 0;
        x.fk += l?.[3] && r.fkw === "operator" ? 1 : 0;
        h.set(pid, x);
      }
    }
    return [...h.values()].filter((x) => x.rounds >= (scope.narrowed ? 1 : 3)).sort((a, b) => b.rounds - a.rounds);
  }, [R, scope, them]);
  const rate = (rs: typeof R, side: "attacker" | "defender") => {
    const x = rs.filter((r) => r.side === side);
    return x.length ? x.filter((r) => r.op > 0).length / x.length : null;
  };
  const full = R.filter((r) => r.buy === "full");
  const wrOf = (rs: typeof R) => (rs.length ? rs.filter((r) => r.won).length / rs.length : null);
  const withOp = wrOf(full.filter((r) => r.op > 0));
  const withoutOp = wrOf(full.filter((r) => r.op === 0));
  const opRounds = R.filter((r) => (r.oph ?? []).length > 0);
  const opKills = holders.reduce((a, h) => a + h.kills, 0);
  const main = holders[0];
  const byMap = useMemo(() => {
    const m = new Map<string, { atk: [number, number]; def: [number, number] }>();
    for (const r of R) {
      const x = m.get(r.m) ?? { atk: [0, 0], def: [0, 0] };
      const k = r.side === "attacker" ? "atk" : "def";
      x[k] = [x[k][0] + 1, x[k][1] + (r.op > 0 ? 1 : 0)];
      m.set(r.m, x);
    }
    return [...m.entries()].filter(([, x]) => x.def[1] + x.atk[1] > 0).sort((a, b) => b[1].def[1] + b[1].atk[1] - (a[1].def[1] + a[1].atk[1]));
  }, [R]);
  const byBuy = useMemo(() => {
    const out: Record<string, [number, number]> = {};
    for (const r of R) {
      const x = out[r.buy] ?? [0, 0];
      out[r.buy] = [x[0] + 1, x[1] + (r.op > 0 ? 1 : 0)];
    }
    return out;
  }, [R]);
  const killsTime = useMemo(() => {
    const bins = TBINS.map(() => 0).concat(0);
    for (const sp of Object.values(them.spatial)) for (const o of sp.op) if (o[5] && scope.roundOk(o[6]) && scope.playerOk(o[4])) bins[tbin(o[2])]++;
    return bins;
  }, [them, scope]);
  const opDef = rate(R, "defender");
  const lgDef = league?.metrics.op_rate_def;
  const tips: string[] = [];
  if (main && main.rounds >= 8) {
    tips.push(`${main.name} is the Operator player: ${main.rounds} rounds with it, ${main.kills} kills and ${main.fk} opening kills. Find out where they set up before you dry peek.`);
    const fkRate = main.fk / Math.max(1, main.rounds);
    if (fkRate > 0.18) tips.push(`${main.name} gets the opening kill in ${pct(fkRate)} of Operator rounds. Smoke or flash the long angles before taking space.`);
    if (main.deaths / Math.max(1, main.rounds) > 0.6) tips.push(`The Operator dies in ${pct(main.deaths / main.rounds)} of the rounds it is held. Trade it with a fast swing and take it.`);
  }
  if (lgDef && opDef !== null && opDef > lgDef.mean + lgDef.sd * 0.5) tips.push(`They bring an Operator on defense more than most teams (${pct(opDef)} vs league ${pct(lgDef.mean)}).`);
  if (withOp !== null && withoutOp !== null && full.length >= 10) {
    const d = withOp - withoutOp;
    tips.push(
      d > 0.04
        ? `Full buys with an Operator win ${pct(withOp)}, vs ${pct(withoutOp)} without. Forcing the Operator out of their economy matters.`
        : `Their Operator rounds don't win more often (${pct(withOp)} with vs ${pct(withoutOp)} without).`,
    );
  }
  const low = (byBuy.eco?.[1] ?? 0) + (byBuy.half?.[1] ?? 0);
  if (low >= 3) tips.push(`They still have the Operator on ${low} low-buy rounds. Expect it even when their economy looks broken.`);
  if (!tips.length) tips.push("Not enough Operator rounds in this selection to call a pattern.");
  const op = them.operator;

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Stat label="Rounds with an Operator, defense" value={pct(opDef)} sub={`league ${pct(lgDef?.mean)} · ${us.team.name} ${pct(rate(usScope.rounds, "defender"))}`} color={RED} />
        <Stat label="Rounds with an Operator, attack" value={pct(rate(R, "attacker"))} sub={`league ${pct(league?.metrics.op_rate_atk?.mean)} · ${us.team.name} ${pct(rate(usScope.rounds, "attacker"))}`} color={RED} />
        <Stat label="Full-buy win % with / without" value={`${pct(withOp)} / ${pct(withoutOp)}`} sub={`${full.length} full buys in scope`} color="#FB923C" />
        <Stat label="Operator kills per Operator round" value={num(opKills / Math.max(1, opRounds.length), 2)} sub={`${opKills} kills in ${opRounds.length} rounds`} color="#FB923C" />
        <Stat label="Rounds the enemy had an Operator" value={R.filter((r) => r.oop > 0).length} sub={scope.narrowed ? "in these rounds" : `${op.deathsToOp} of their deaths came from it`} color="#94A3B8" />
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
                {holders.map((h) => (
                  <tr key={h.id}>
                    <th className="font-semibold">{h.name}</th>
                    <td>
                      <Bar value={h.rounds} max={holders[0].rounds} color={RED} width={64} label={h.rounds} />
                    </td>
                    <td className="tabular-nums">
                      <span className="text-orange-600">{h.atk}</span> / <span className="text-blue-600">{h.def}</span>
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
          {!holders.length && <span className="text-slate-500">No Operator rounds in this selection.</span>}
        </Card>
        <Card accent={RED}>
          <SectionTitle color="#F43F5E">How to play against it</SectionTitle>
          {tips.map((t) => (
            <Callout key={t} color={RED} tint="#FB718526">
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
          >
            Operator angles
          </SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {!scope.map && maps.map(([m, n]) => (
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
                      <Bar value={x.def[1]} max={x.def[0]} color="#60A5FA" width={70} label={pct(x.def[1] / Math.max(1, x.def[0]))} />
                    </td>
                    <td>
                      <Bar value={x.atk[1]} max={x.atk[0]} color="#FB923C" width={70} label={pct(x.atk[1] / Math.max(1, x.atk[0]))} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card>
            <SectionTitle color="#F43F5E">By their buy</SectionTitle>
            {(["pistol", "eco", "half", "full"] as const).map((b) => {
              const [n, o] = byBuy[b] ?? [0, 0];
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
            <MiniBars values={killsTime} labels={TIME_LABELS} color={RED} height={70} />
          </Card>
          <Card>
            <SectionTitle color="#F43F5E" sub={scope.narrowed ? "whole season" : undefined}>Where it kills</SectionTitle>
            {op.killZones.slice(0, 8).map((z) => (
              <div key={z.side + z.zone} className="grid grid-cols-[1fr_auto] text-[13px]">
                <span>
                  <b style={{ color: z.side === "attacker" ? "#FB923C" : "#60A5FA" }}>{z.side === "attacker" ? "ATK" : "DEF"}</b> {z.zone}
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

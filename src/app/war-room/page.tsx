"use client";

import { useMemo, useState } from "react";
import { StepPage } from "@/components/StepPage";
import { MapCanvas, type Layer, type Pt } from "@/components/MapCanvas";
import { RoundExplorer } from "@/components/RoundExplorer";
import { QUESTIONS, QuestionAnswer, QuestionList, RoundTimeline, type Question } from "@/components/MapQuestions";
import { Bar, Card, Chip, MiniBars, SectionTitle, Segmented, Toggle } from "@/components/ui";
import { agentColor, pct, SIDE_COLOR, title } from "@/lib/format";
import type { TeamProfile } from "@/lib/types";

type SideF = "attacker" | "defender" | "both";
type LayerKey = "kills" | "deaths" | "fk" | "plants" | "util" | "setup" | "op";

const LAYERS: { key: LayerKey; label: string; color: string; palette: [string, string, string] }[] = [
  { key: "kills", label: "Their kills", color: "#16A34A", palette: ["#86EFAC", "#22C55E", "#14532D"] },
  { key: "deaths", label: "Their deaths", color: "#DC2626", palette: ["#FDA4AF", "#EF4444", "#7F1D1D"] },
  { key: "fk", label: "Opening duels", color: "#F59E0B", palette: ["#FDE68A", "#F59E0B", "#92400E"] },
  { key: "plants", label: "Plants", color: "#7C3AED", palette: ["#DDD6FE", "#8B5CF6", "#4C1D95"] },
  { key: "util", label: "Utility casts", color: "#0EA5E9", palette: ["#BAE6FD", "#0EA5E9", "#0C4A6E"] },
  { key: "setup", label: "Defender setup (first 20s)", color: "#2563EB", palette: ["#BFDBFE", "#3B82F6", "#1E3A8A"] },
  { key: "op", label: "Operator kills", color: "#E11D48", palette: ["#FECDD3", "#F43F5E", "#881337"] },
];

export default function WarRoomPage() {
  return (
    <StepPage n={2} title={({ them }) => `${them.team.name} map war room`}>
      {({ them, us }) => <WarRoom them={them} us={us} />}
    </StepPage>
  );
}

function WarRoom({ them, us }: { them: TeamProfile; us: TeamProfile }) {
  const maps = useMemo(() => {
    const c = new Map<string, number>();
    for (const g of them.games) c.set(g.map, (c.get(g.map) ?? 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1]);
  }, [them]);
  const [map, setMap] = useState<string>(maps[0]?.[0] ?? "ascent");
  const [side, setSide] = useState<SideF>("attacker");
  const [mode, setMode] = useState<"heat" | "dots">("heat");
  const [on, setOn] = useState<Record<LayerKey, boolean>>({ kills: false, deaths: false, fk: true, plants: true, util: false, setup: false, op: false });
  const [tMax, setTMax] = useState(100);
  const [tMin, setTMin] = useState(-30);
  const [player, setPlayer] = useState<string>("all");
  const [qid, setQid] = useState<string | null>(null);
  const q = QUESTIONS.find((x) => x.id === qid) ?? null;
  const pick = (x: Question) => {
    setQid(x.id);
    setSide(x.side);
    setTMin(x.from);
    setTMax(x.to);
    setMode("dots");
    setOn({ kills: true, deaths: true, fk: false, plants: x.id === "a3", util: true, setup: false, op: false });
  };
  const activeMap = maps.some(([m]) => m === map) ? map : maps[0]?.[0];
  const sp = them.spatial[activeMap];
  const sideOk = (s: 0 | 1) => side === "both" || (side === "attacker" ? s === 0 : s === 1);
  const tOk = (t: number) => t >= tMin && t <= tMax;
  const pOk = (p: string) => player === "all" || p === player;

  const layers: Layer[] = useMemo(() => {
    if (!sp) return [];
    const out: Layer[] = [];
    const add = (key: LayerKey, pts: Pt[]) => {
      const L = LAYERS.find((l) => l.key === key)!;
      out.push({ id: key, kind: mode, points: pts, color: L.color, palette: L.palette, opacity: mode === "heat" ? 0.8 : 0.9 });
    };
    if (on.kills) add("kills", sp.kills.filter((k) => sideOk(k[3]) && tOk(k[2]) && pOk(k[5])).map((k) => ({ u: k[0], v: k[1], r: 6, title: `${them.names[k[5]] ?? ""} ${k[4] ?? ""} ${k[2]}s` })));
    if (on.deaths) add("deaths", sp.deaths.filter((k) => sideOk(k[3]) && tOk(k[2]) && pOk(k[5])).map((k) => ({ u: k[0], v: k[1], r: 6, title: `${them.names[k[5]] ?? ""} died ${k[2]}s` })));
    if (on.fk) {
      const pts: Pt[] = [];
      for (const k of sp.kills) if (k[6] && sideOk(k[3]) && tOk(k[2]) && pOk(k[5])) pts.push({ u: k[0], v: k[1], r: 8, color: "#16A34A", title: `Opening kill by ${them.names[k[5]] ?? ""} (${k[4]}) at ${k[2]}s` });
      for (const k of sp.deaths) if (k[6] && sideOk(k[3]) && tOk(k[2]) && pOk(k[5])) pts.push({ u: k[0], v: k[1], r: 8, color: "#DC2626", ring: true, title: `Opening death: ${them.names[k[5]] ?? ""} at ${k[2]}s` });
      add("fk", pts);
    }
    if (on.plants && side !== "defender") add("plants", sp.plants.filter((p) => tOk(p[2])).map((p) => ({ u: p[0], v: p[1], r: 7, color: p[4] ? "#7C3AED" : "#C4B5FD", title: `${p[3]} plant at ${p[2]}s, round ${p[4] ? "won" : "lost"}` })));
    if (on.util) add("util", sp.casts.filter((c) => sideOk(c[3]) && tOk(c[2]) && pOk(c[6])).map((c) => ({ u: c[0], v: c[1], r: 5, color: agentColor(c[5]), title: `${title(c[5])} ${title(c[4])} ${c[2]}s` })));
    if (on.setup && side !== "attacker") add("setup", sp.setup.filter((s) => pOk(s[3])).map((s) => ({ u: s[0], v: s[1], r: 6, title: `${them.names[s[3]] ?? ""} at ${s[2]}s` })));
    if (on.op) add("op", sp.op.filter((o) => sideOk(o[3]) && tOk(o[2]) && pOk(o[4])).map((o) => ({ u: o[0], v: o[1], r: 8, color: o[5] ? "#E11D48" : "#1F2937", ring: !o[5], title: `${them.names[o[4]] ?? ""} ${o[5] ? "Operator kill" : "died holding the Operator"} at ${o[2]}s` })));
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp, on, side, mode, tMin, tMax, player, them]);

  const rounds = them.rounds.filter((r) => r.m === activeMap);
  const atk = rounds.filter((r) => r.side === "attacker");
  const def = rounds.filter((r) => r.side === "defender");
  const sites = useMemo(() => {
    const s = new Map<string, { n: number; won: number; t: number[] }>();
    for (const r of atk) {
      if (!r.plant) continue;
      const x = s.get(r.plant) ?? { n: 0, won: 0, t: [] };
      x.n++;
      x.won += r.won ? 1 : 0;
      if (r.pt !== null) x.t.push(r.pt);
      s.set(r.plant, x);
    }
    return [...s.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [atk]);
  const retake = useMemo(() => {
    const s = new Map<string, { n: number; won: number }>();
    for (const r of def) {
      if (!r.plant) continue;
      const x = s.get(r.plant) ?? { n: 0, won: 0 };
      x.n++;
      x.won += r.won ? 1 : 0;
      s.set(r.plant, x);
    }
    return s;
  }, [def]);
  const fkZones = useMemo(() => {
    const z = new Map<string, { us: number; them: number }>();
    for (const r of rounds) {
      if (r.fk === null || !r.fkz || (side !== "both" && r.side !== side)) continue;
      const x = z.get(r.fkz) ?? { us: 0, them: 0 };
      if (r.fk) x.them++;
      else x.us++;
      z.set(r.fkz, x);
    }
    return [...z.entries()].sort((a, b) => b[1].us + b[1].them - (a[1].us + a[1].them)).slice(0, 7);
  }, [rounds, side]);
  const plantHist = useMemo(() => {
    const bins = [0, 0, 0, 0, 0, 0, 0];
    for (const r of atk) if (r.pt !== null) bins[Math.min(6, Math.floor(r.pt / 15))]++;
    return bins;
  }, [atk]);
  const pool = them.pool[activeMap];
  const comps = them.comps[activeMap] ?? [];
  const roster = them.core;
  const median = (a: number[]) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : null);

  if (!activeMap) return <Card>No maps recorded for {them.team.name}.</Card>;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {maps.map(([m, n]) => (
          <button
            key={m}
            onClick={() => setMap(m)}
            className={`rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors ${m === activeMap ? "border-teal-600 bg-teal-600 text-white" : "border-slate-200 bg-white hover:border-teal-400"}`}
          >
            {title(m)} <span className={m === activeMap ? "text-teal-100" : "text-slate-400"}>{n}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(340px,1fr)]">
        <Card className="self-start xl:sticky xl:top-4">
          <SectionTitle
            color="#14B8A6"
            sub={`${rounds.length} rounds on ${title(activeMap)}`}
            right={
              <>
                <Segmented
                  value={side}
                  onChange={(v) => { setSide(v); setQid(null); }}
                  color={side === "defender" ? SIDE_COLOR.defender : side === "attacker" ? SIDE_COLOR.attacker : "#334155"}
                  options={[
                    { value: "attacker", label: "Attack" },
                    { value: "defender", label: "Defense" },
                    { value: "both", label: "Both" },
                  ]}
                />
                <Segmented value={mode} onChange={setMode} color="#0F766E" options={[{ value: "heat", label: "Heatmap" }, { value: "dots", label: "Dots" }]} />
              </>
            }
          >
            Where it happens
          </SectionTitle>
          <div className="flex flex-wrap gap-2">
            {LAYERS.map((l) => (
              <Toggle key={l.key} on={on[l.key]} color={l.color} onClick={() => setOn((o) => ({ ...o, [l.key]: !o[l.key] }))}>
                {l.label}
              </Toggle>
            ))}
          </div>
          <div className="flex flex-col gap-4">
            <MapCanvas map={activeMap} layers={layers} />
            <div className="grid gap-4 text-[13px] sm:grid-cols-3">
              <label className="flex flex-col gap-1.5">
                <span className="font-semibold">Player</span>
                <select value={player} onChange={(e) => setPlayer(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5">
                  <option value="all">Whole team</option>
                  {roster.map((p) => (
                    <option key={p} value={p}>
                      {them.names[p]}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex flex-col gap-1.5">
                <span className="font-semibold">Round time</span>
                <span className="text-slate-500">
                  {tMin < 0 ? "Buy phase" : `${tMin}s`} to {tMax >= 100 ? "end" : `${tMax}s`}
                </span>
                <label className="flex flex-col text-xs text-slate-500">
                  From
                  <input type="range" min={-30} max={100} step={5} value={tMin} onChange={(e) => setTMin(Math.min(+e.target.value, tMax - 5))} />
                </label>
                <label className="flex flex-col text-xs text-slate-500">
                  To
                  <input type="range" min={-25} max={120} step={5} value={tMax} onChange={(e) => setTMax(Math.max(+e.target.value, tMin + 5))} />
                </label>
                <div className="flex flex-wrap gap-1">
                  {[
                    ["Early", -30, 20],
                    ["Mid-round", 20, 50],
                    ["Late", 50, 120],
                    ["All", -30, 120],
                  ].map(([l, a, b]) => (
                    <button key={l as string} onClick={() => { setTMin(a as number); setTMax(b as number); }} className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold hover:bg-slate-200">
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-1.5 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">Reading the map</span>
                <span>Layout and sites are drawn from player positions in the data. Attackers spawn at the bottom.</span>
                {on.fk && (
                  <span>
                    <b className="text-green-700">●</b> their opening kill, <b className="text-red-700">○</b> their opening death.
                  </span>
                )}
                {on.plants && <span>Dark purple plants were won, light purple lost.</span>}
              </div>
            </div>
          </div>
          <RoundTimeline sp={sp} side={side} from={tMin} to={tMax} />
        </Card>

        <div className="flex flex-col gap-5">
          <Card>
            <SectionTitle color="#14B8A6" sub="pick a question, read the map">
              Ask about this map
            </SectionTitle>
            <QuestionList active={qid} onPick={pick} />
          </Card>
          {q && <QuestionAnswer q={q} them={them} map={activeMap} rounds={rounds} />}
          <Card>
            <SectionTitle color="#14B8A6" sub={pool ? `${pool.w}–${pool.l} in maps` : ""}>
              {title(activeMap)} at a glance
            </SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-orange-50 p-3">
                <div className="text-xs font-semibold text-orange-700">Attack rounds</div>
                <div className="font-display text-2xl font-bold text-orange-700">{pct(atk.filter((r) => r.won).length / Math.max(1, atk.length))}</div>
                <div className="text-xs text-slate-500">{atk.length} rounds</div>
              </div>
              <div className="rounded-xl bg-blue-50 p-3">
                <div className="text-xs font-semibold text-blue-700">Defense rounds</div>
                <div className="font-display text-2xl font-bold text-blue-700">{pct(def.filter((r) => r.won).length / Math.max(1, def.length))}</div>
                <div className="text-xs text-slate-500">{def.length} rounds</div>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-semibold">Which site they hit (attack plants)</span>
              {sites.map(([s, x]) => (
                <div key={s} className="grid grid-cols-[52px_1fr_auto] items-center gap-2 text-[13px]">
                  <span className="font-bold">{s} site</span>
                  <Bar value={x.n} max={Math.max(...sites.map(([, y]) => y.n))} color="#7C3AED" width="100%" />
                  <span className="whitespace-nowrap text-slate-600 tabular-nums">
                    {x.n} · won {pct(x.won / x.n)} · {median(x.t) ?? "–"}s
                  </span>
                </div>
              ))}
              <span className="text-xs text-slate-500">
                Plant rate {pct(atk.filter((r) => r.plant).length / Math.max(1, atk.length))}. Retakes on defense:{" "}
                {[...retake.entries()].map(([s, x]) => `${s} ${x.won}/${x.n}`).join(", ") || "none"}.
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold">When they plant</span>
              <MiniBars values={plantHist} labels={["0-15", "15-30", "30-45", "45-60", "60-75", "75-90", "90+"]} color="#7C3AED" height={54} />
            </div>
          </Card>
          <Card>
            <SectionTitle color="#14B8A6" sub={side === "both" ? "both sides" : side === "attacker" ? "their attack" : "their defense"}>
              Where the first duel happens
            </SectionTitle>
            <table className="t">
              <thead>
                <tr>
                  <th>Zone</th>
                  <th>Their opening kill</th>
                  <th>Their opening death</th>
                </tr>
              </thead>
              <tbody>
                {fkZones.map(([z, x]) => (
                  <tr key={z}>
                    <th className="font-semibold">{z}</th>
                    <td className="font-semibold text-green-700 tabular-nums">{x.them}</td>
                    <td className="font-semibold text-red-700 tabular-nums">{x.us}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card>
            <SectionTitle color="#14B8A6">Compositions on {title(activeMap)}</SectionTitle>
            {comps.map((c) => (
              <div key={c.agents.join()} className="flex flex-wrap items-center gap-1.5">
                {c.agents.map((a) => (
                  <Chip key={a} color="#fff" tint={agentColor(a.toLowerCase())} solid={false}>
                    <span style={{ color: "#fff" }}>{a}</span>
                  </Chip>
                ))}
                <span className="ml-auto text-xs text-slate-500">
                  {c.n} map{c.n > 1 ? "s" : ""}
                </span>
              </div>
            ))}
          </Card>
        </div>
      </div>

      <RoundExplorer them={them} us={us} map={activeMap} />
    </>
  );
}

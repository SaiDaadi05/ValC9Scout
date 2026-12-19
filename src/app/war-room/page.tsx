"use client";

import { useMemo, useState } from "react";
import { Page } from "@/components/Page";
import { MapCanvas, type Layer, type Pt } from "@/components/MapCanvas";
import { RoundExplorer } from "@/components/RoundExplorer";
import { QUESTIONS, QuestionAnswer, QuestionList, RoundTimeline, type Question } from "@/components/MapQuestions";
import { Bar, Card, MiniBars, SectionTitle, Segmented, Toggle } from "@/components/ui";
import { ACCENT, pct, title } from "@/lib/format";
import type { TeamProfile } from "@/lib/types";
import type { Scope } from "@/lib/filters";
import { useMatch } from "@/components/MatchContext";
import { AgentName, useIcons } from "@/lib/icons";

type SideF = "attacker" | "defender" | "both";
type LayerKey = "kills" | "deaths" | "fk" | "plants" | "util" | "setup" | "op";

const SKY: [string, string, string] = ["#0C4A6E", "#38BDF8", "#E0F2FE"];
const GRAY: [string, string, string] = ["#334155", "#94A3B8", "#F1F5F9"];
const LAYERS: { key: LayerKey; label: string; color: string; palette: [string, string, string] }[] = [
  { key: "fk", label: "Opening duels", color: ACCENT, palette: SKY },
  { key: "plants", label: "Plants", color: "#BAE6FD", palette: SKY },
  { key: "kills", label: "Kills", color: ACCENT, palette: SKY },
  { key: "deaths", label: "Deaths", color: "#CBD5E1", palette: GRAY },
  { key: "util", label: "Utility", color: "#7DD3FC", palette: SKY },
  { key: "setup", label: "Setups", color: ACCENT, palette: SKY },
  { key: "op", label: "Operator", color: ACCENT, palette: SKY },
];

export default function WarRoomPage() {
  return (
    <Page href="/war-room" title={({ them, scope }) => `${them.team.name} on ${title(scope.map ?? "")}`}>
      {({ them, us, scope }) => <WarRoom them={them} us={us} scope={scope} />}
    </Page>
  );
}

function WarRoom({ them, us, scope }: { them: TeamProfile; us: TeamProfile; scope: Scope }) {
  const { filters, setFilters } = useMatch();
  const icons = useIcons();
  const side: SideF = filters.side;
  const setSide = (v: SideF) => setFilters({ side: v });
  const [mode, setMode] = useState<"heat" | "dots">("heat");
  const [callouts, setCallouts] = useState(true);
  const [on, setOn] = useState<Record<LayerKey, boolean>>({ kills: false, deaths: false, fk: true, plants: true, util: false, setup: false, op: false });
  const [tMax, setTMax] = useState(120);
  const [tMin, setTMin] = useState(-30);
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
  const activeMap = scope.map ?? "";
  const sp = them.spatial[activeMap];
  const { roundOk, playerOk } = scope;
  // side is already part of the round filter; points without a round link still check it here
  const sideOk = (s: 0 | 1, ri?: number) => roundOk(ri) && (side === "both" || (side === "attacker" ? s === 0 : s === 1));
  const tOk = (t: number) => t >= tMin && t <= tMax;
  const pOk = playerOk;

  const layers: Layer[] = useMemo(() => {
    if (!sp) return [];
    const out: Layer[] = [];
    const add = (key: LayerKey, pts: Pt[]) => {
      const L = LAYERS.find((l) => l.key === key)!;
      out.push({ id: key, kind: mode, points: pts, color: L.color, palette: L.palette, opacity: mode === "heat" ? 0.8 : 0.9 });
    };
    if (on.kills) add("kills", sp.kills.filter((k) => sideOk(k[3], k[8]) && tOk(k[2]) && pOk(k[5])).map((k) => ({ u: k[0], v: k[1], r: 6, title: `${them.names[k[5]] ?? ""} ${k[4] ?? ""} ${k[2]}s` })));
    if (on.deaths) add("deaths", sp.deaths.filter((k) => sideOk(k[3], k[8]) && tOk(k[2]) && pOk(k[5])).map((k) => ({ u: k[0], v: k[1], r: 6, title: `${them.names[k[5]] ?? ""} died ${k[2]}s` })));
    if (on.fk) {
      const pts: Pt[] = [];
      for (const k of sp.kills) if (k[6] && sideOk(k[3], k[8]) && tOk(k[2]) && pOk(k[5])) pts.push({ u: k[0], v: k[1], r: 8, color: ACCENT, title: `Opening kill by ${them.names[k[5]] ?? ""} (${k[4]}) at ${k[2]}s` });
      for (const k of sp.deaths) if (k[6] && sideOk(k[3], k[8]) && tOk(k[2]) && pOk(k[5])) pts.push({ u: k[0], v: k[1], r: 8, color: "#E2E8F0", ring: true, title: `Opening death: ${them.names[k[5]] ?? ""} at ${k[2]}s` });
      add("fk", pts);
    }
    if (on.plants && side !== "defender") add("plants", sp.plants.filter((p) => roundOk(p[5]) && tOk(p[2])).map((p) => ({ u: p[0], v: p[1], r: 7, color: p[4] ? ACCENT : "#64748B", title: `${p[3]} plant at ${p[2]}s, round ${p[4] ? "won" : "lost"}` })));
    if (on.util) {
      const cs = sp.casts.filter((c) => sideOk(c[3], c[9]) && tOk(c[2]) && pOk(c[6]));
      // with few enough casts, show each one as its ability icon
      const big = mode === "dots" && cs.length <= 250;
      add("util", cs.map((c) => {
        const ic = big ? icons.ability(c[4]) : null;
        return { u: c[0], v: c[1], r: ic ? 12 : 5, icon: ic?.src, color: ic ? "#1E293B" : "#7DD3FC", title: `${title(c[5])} ${ic?.name ?? title(c[4])} ${c[2]}s` };
      }));
    }
    if (on.setup && side !== "attacker") add("setup", sp.setup.filter((s) => roundOk(s[4]) && pOk(s[3])).map((s) => ({ u: s[0], v: s[1], r: 6, title: `${them.names[s[3]] ?? ""} at ${s[2]}s` })));
    if (on.op) add("op", sp.op.filter((o) => sideOk(o[3], o[6]) && tOk(o[2]) && pOk(o[4])).map((o) => ({ u: o[0], v: o[1], r: 8, color: o[5] ? ACCENT : "#1F2937", ring: !o[5], title: `${them.names[o[4]] ?? ""} ${o[5] ? "Operator kill" : "died holding the Operator"} at ${o[2]}s` })));
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp, on, side, mode, tMin, tMax, scope, them, icons]);

  const rounds = scope.rounds;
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
  const median = (a: number[]) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : null);

  if (!activeMap) return <Card>No maps recorded for {them.team.name}.</Card>;

  return (
    <>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(340px,1fr)]">
        <Card className="self-start xl:sticky xl:top-4">
          <div className="flex flex-wrap items-center gap-2">
            {LAYERS.map((l) => (
              <Toggle key={l.key} on={on[l.key]} color={l.color} onClick={() => setOn((o) => ({ ...o, [l.key]: !o[l.key] }))}>
                {l.label}
              </Toggle>
            ))}
            <div className="ml-auto flex items-center gap-2">
              <Toggle on={callouts} color="#CBD5E1" onClick={() => setCallouts((c) => !c)}>
                Callouts
              </Toggle>
              <Segmented value={mode} onChange={setMode} options={[{ value: "heat", label: "Heat" }, { value: "dots", label: "Dots" }]} />
            </div>
          </div>
          <MapCanvas map={activeMap} layers={layers} callouts={callouts} />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12.5px] text-slate-500">
            <div className="flex gap-1" role="group" aria-label="Round time">
              {[
                ["Early", -30, 20],
                ["Mid", 20, 50],
                ["Late", 50, 120],
                ["Any time", -30, 120],
              ].map(([l, a, b]) => {
                const sel = tMin === a && tMax === b;
                return (
                  <button key={l as string} aria-pressed={sel} onClick={() => { setTMin(a as number); setTMax(b as number); }} className={`rounded-md px-2.5 py-1 font-medium ${sel ? "bg-slate-200 text-slate-950" : "bg-canvas hover:text-slate-800"}`}>
                    {l}
                  </button>
                );
              })}
            </div>
            <label className="flex items-center gap-2">
              <span className="w-16 text-right tabular-nums">{tMin < 0 ? "Buy" : `${tMin}s`}</span>
              <input aria-label="From" className="w-24" type="range" min={-30} max={100} step={5} value={tMin} onChange={(e) => setTMin(Math.min(+e.target.value, tMax - 5))} />
              <input aria-label="To" className="w-24" type="range" min={-25} max={120} step={5} value={tMax} onChange={(e) => setTMax(Math.max(+e.target.value, tMin + 5))} />
              <span className="w-10 tabular-nums">{tMax >= 100 ? "End" : `${tMax}s`}</span>
            </label>
            {on.fk && (
              <span className="ml-auto">
                <b style={{ color: ACCENT }}>●</b> their opening kill <b className="ml-2 text-slate-700">○</b> death
              </span>
            )}
          </div>
          <RoundTimeline sp={sp} side={side} from={tMin} to={tMax} />
        </Card>

        <div className="flex flex-col gap-5">
          <Card>
            <SectionTitle>Questions</SectionTitle>
            <QuestionList active={qid} onPick={pick} />
          </Card>
          {q && <QuestionAnswer q={q} them={them} map={activeMap} rounds={rounds} />}
          <Card>
            <SectionTitle right={pool && <span className="text-[12.5px] text-slate-400">{pool.w}–{pool.l} in maps</span>}>Sites</SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              {[
                ["Attack win", atk],
                ["Defense win", def],
              ].map(([l, rs]) => (
                <div key={l as string} className="flex flex-col rounded-lg bg-canvas px-3 py-2.5">
                  <span className="text-[12px] text-slate-400">{l as string}</span>
                  <span className="font-display text-2xl font-semibold text-slate-950">{pct((rs as typeof atk).filter((r) => r.won).length / Math.max(1, (rs as typeof atk).length))}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-[12px] text-slate-400">Plants · round win · median time</span>
              {sites.map(([s, x]) => (
                <div key={s} className="grid grid-cols-[52px_1fr_auto] items-center gap-2 text-[13px]">
                  <span className="font-semibold">{s}</span>
                  <Bar value={x.n} max={Math.max(...sites.map(([, y]) => y.n))} color={ACCENT} width="100%" />
                  <span className="whitespace-nowrap text-slate-600 tabular-nums">
                    {x.n} · won {pct(x.won / x.n)} · {median(x.t) ?? "–"}s
                  </span>
                </div>
              ))}
              <span className="text-[12px] text-slate-400">
                Plant rate {pct(atk.filter((r) => r.plant).length / Math.max(1, atk.length))} · retakes {[...retake.entries()].map(([s, x]) => `${s} ${x.won}/${x.n}`).join(", ") || "none"}
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] text-slate-400">Plant time (s)</span>
              <MiniBars values={plantHist} labels={["0", "15", "30", "45", "60", "75", "90+"]} height={48} />
            </div>
          </Card>
          <Card>
            <SectionTitle>Opening duels by zone</SectionTitle>
            <table className="t">
              <thead>
                <tr>
                  <th>Zone</th>
                  <th>Won</th>
                  <th>Lost</th>
                </tr>
              </thead>
              <tbody>
                {fkZones.map(([z, x]) => (
                  <tr key={z}>
                    <th className="font-semibold">{z}</th>
                    <td className="tabular-nums text-sky-400">{x.them}</td>
                    <td className="tabular-nums text-slate-500">{x.us}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card>
            <SectionTitle>Compositions</SectionTitle>
            {comps.map((c) => (
              <div key={c.agents.join()} className="flex items-center gap-3 text-[13px]">
                <span className="flex min-w-0 flex-1 flex-wrap gap-1.5 text-slate-700">
                  {c.agents.map((a) => (
                    <AgentName key={a} name={a} size={22} hideName />
                  ))}
                  <span className="ml-1 self-center text-[12px] text-slate-400">{c.agents.join(", ")}</span>
                </span>
                <span className="text-[12px] tabular-nums text-slate-400">{c.n}</span>
              </div>
            ))}
          </Card>
        </div>
      </div>

      <RoundExplorer key={activeMap} them={them} us={us} map={activeMap} scope={scope} />
    </>
  );
}

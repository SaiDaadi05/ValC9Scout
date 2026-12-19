"use client";

import { useEffect, useMemo, useState } from "react";
import { MapCanvas, type Layer, type Line, type Pt } from "./MapCanvas";
import { Card, Chip, Icon, SectionTitle } from "./ui";
import { useReplay } from "@/lib/useData";
import { agentColor, BUY_COLOR, BUY_LABEL, SIDE_COLOR, title } from "@/lib/format";
import type { TeamProfile } from "@/lib/types";
import type { Scope } from "@/lib/filters";

const THEM_C = "#FB7185";
const OPP_C = "#38BDF8";

export function RoundExplorer({ them, map, scope }: { them: TeamProfile; us: TeamProfile; map: string; scope: Scope }) {
  const games = scope.games.filter((g) => g.map === map);
  const [gid, setGid] = useState<string | null>(null);
  const active = games.find((g) => g.gid === gid) ?? games[0];
  const { data: rep, loading } = useReplay(active?.gid ?? null);
  // rounds of the open game that pass the filters
  const matching = new Set(scope.rounds.filter((r) => r.gid === active?.gid).map((r) => r.rn));
  const [rnSel, setRn] = useState<number | null>(null);
  const rn = rnSel ?? Math.min(...matching, 99);
  const [t, setT] = useState(200);
  const [playing, setPlaying] = useState(false);
  const round = rep?.rounds.find((r) => r.rn === rn) ?? rep?.rounds[0];
  const tid = them.team.id;

  useEffect(() => {
    if (!playing || !round) return;
    const id = setInterval(() => {
      setT((x) => {
        if (x >= round.dur) {
          setPlaying(false);
          return x;
        }
        return Math.round((x + 1) * 10) / 10;
      });
    }, 120);
    return () => clearInterval(id);
  }, [playing, round]);

  const view = useMemo(() => {
    if (!rep || !round) return null;
    const team = (pid: string) => rep.players[pid]?.team;
    const nm = (pid: string) => rep.players[pid]?.name ?? pid;
    const casts: Pt[] = [];
    const lines: Line[] = [];
    for (const c of round.casts) {
      if (c[0] > t || !c[4]) continue;
      const ag = rep.players[c[1]]?.agent;
      casts.push({ u: c[4][0], v: c[4][1], r: 6, color: agentColor(ag), title: `${c[0]}s ${nm(c[1])}: ${title(c[2])}` });
      if (c[5]) lines.push({ a: c[4], b: [c[4][0] + c[5][0] * 0.05, c[4][1] + c[5][1] * 0.05], color: agentColor(ag), width: 2.5, arrow: true });
    }
    const kills: Pt[] = [];
    for (const k of round.kills) {
      if (k[0] > t) continue;
      const mine = team(k[1]) === tid;
      if (k[4] && k[5]) lines.push({ a: k[4], b: k[5], color: mine ? THEM_C : OPP_C, dashed: true, width: 2.5 });
      if (k[5]) kills.push({ u: k[5][0], v: k[5][1], r: 9, color: team(k[2]) === tid ? THEM_C : OPP_C, ring: true, label: nm(k[2]), title: `${k[0]}s ${nm(k[1])} killed ${nm(k[2])} (${k[3] ?? "?"})` });
      if (k[4]) kills.push({ u: k[4][0], v: k[4][1], r: 7, color: mine ? THEM_C : OPP_C, title: `${nm(k[1])}` });
    }
    const layers: Layer[] = [
      { id: "casts", kind: "dots", points: casts, color: "#0EA5E9", opacity: 0.85 },
      { id: "kills", kind: "dots", points: kills, color: THEM_C },
    ];
    if (round.plant?.uv && round.plant.t <= t) layers.push({ id: "plant", kind: "dots", points: [{ u: round.plant.uv[0], v: round.plant.uv[1], r: 14, color: "#A78BFA", label: "SPIKE", title: `Planted at ${round.plant.t}s` }], color: "#A78BFA" });
    const events = [
      ...round.kills.map((k) => ({ t: k[0], kind: "kill" as const, text: `${nm(k[1])} killed ${nm(k[2])}`, sub: k[3] ? title(k[3]) : "", mine: team(k[1]) === tid })),
      ...round.casts.filter((c) => c[3] === "ULTIMATE").map((c) => ({ t: c[0], kind: "ult" as const, text: `${nm(c[1])} ultimate`, sub: title(c[2]), mine: team(c[1]) === tid })),
      ...(round.plant ? [{ t: round.plant.t, kind: "plant" as const, text: `Spike planted on ${round.plant.site ?? "?"}`, sub: nm(round.plant.by), mine: team(round.plant.by) === tid }] : []),
      ...(round.defuse ? [{ t: round.defuse.t, kind: "defuse" as const, text: "Spike defused", sub: nm(round.defuse.by), mine: team(round.defuse.by) === tid }] : []),
    ].sort((a, b) => a.t - b.t);
    return { layers, lines, events };
  }, [rep, round, t, tid]);

  if (!games.length) return null;
  const opp = active ? Object.entries(rep?.teams ?? {}).find(([id]) => id !== tid) : undefined;
  return (
    <Card>
      <SectionTitle
        color="#14B8A6"
        sub="every kill, ability and plant, replayed on the map"
        right={
          <select value={active?.gid} onChange={(e) => { setGid(e.target.value); setRn(null); setT(200); }} className="rounded-lg border border-slate-300 bg-panel px-2 py-1.5 text-[13px]">
            {games.map((g) => (
              <option key={g.gid} value={g.gid}>
                {g.date} vs {g.opp} ({g.score}–{g.oscore})
              </option>
            ))}
          </select>
        }
      >
        Round explorer
      </SectionTitle>
      {loading || !rep || !round || !view ? (
        <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
      ) : (
        <>
          <div className="flex flex-wrap gap-1" role="tablist" aria-label="Rounds">
            {rep.rounds.map((r) => {
              const won = r.win === tid;
              const sel = r.rn === round.rn;
              const inScope = matching.has(r.rn);
              return (
                <button
                  key={r.rn}
                  role="tab"
                  aria-selected={sel}
                  onClick={() => { setRn(r.rn); setT(200); setPlaying(false); }}
                  title={`Round ${r.rn}: ${won ? them.team.name : opp?.[1]} won (${r.wt ?? ""}), ${them.team.name} ${BUY_LABEL[r.buy[tid]]}`}
                  className={`flex h-11 w-9 flex-col items-center justify-center rounded-md text-[11px] font-bold ${sel ? "ring-2 ring-slate-900 ring-offset-2 ring-offset-[#111a2d]" : ""}`}
                  style={{ background: won ? "#FB718526" : "#38BDF826", color: won ? THEM_C : OPP_C, opacity: inScope || sel ? 1 : 0.3 }}
                >
                  {r.rn}
                  <span className="mt-0.5 h-1.5 w-5 rounded-full" style={{ background: BUY_COLOR[r.buy[tid]] }} />
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <Chip color={THEM_C} tint="#FB718526">{them.team.name} won</Chip>
            <Chip color={OPP_C} tint="#38BDF826">{opp?.[1]} won</Chip>
            {matching.size < rep.rounds.length && <span>Faded rounds don&apos;t match the filters.</span>}
            {Object.entries(BUY_COLOR).map(([k, c]) => (
              <span key={k} className="flex items-center gap-1">
                <span className="h-1.5 w-4 rounded-full" style={{ background: c }} /> {BUY_LABEL[k]}
              </span>
            ))}
          </div>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="flex flex-col gap-3">
              <MapCanvas map={map} layers={view.layers} lines={view.lines} />
              <div className="flex items-center gap-3">
                <button onClick={() => { if (t >= round.dur) setT(0); setPlaying((p) => !p); }} className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-600 text-white" aria-label={playing ? "Pause" : "Play"}>
                  <Icon name={playing ? "pause" : "play"} size={16} />
                </button>
                <input aria-label="Round time" type="range" min={0} max={Math.ceil(round.dur)} step={0.5} value={Math.min(t, round.dur)} onChange={(e) => { setT(+e.target.value); setPlaying(false); }} className="flex-1" />
                <span className="w-14 text-right font-semibold tabular-nums">{Math.min(t, round.dur).toFixed(0)}s</span>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-2 text-[13px]">
                {Object.entries(rep.teams).map(([id, name]) => (
                  <div key={id} className="rounded-xl p-2.5" style={{ background: id === tid ? "#FB718526" : "#38BDF81F" }}>
                    <div className="font-bold" style={{ color: id === tid ? THEM_C : OPP_C }}>
                      {name}
                    </div>
                    <div style={{ color: SIDE_COLOR[round.sides[id]] }} className="text-xs font-semibold">
                      {round.sides[id] === "attacker" ? "Attack" : "Defense"} · {BUY_LABEL[round.buy[id]]}
                    </div>
                    <div className="text-xs text-slate-500">Loadout {round.lv[id]?.toLocaleString()}</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {Object.entries(rep.players)
                        .filter(([, p]) => p.team === id)
                        .map(([pid, p]) => (
                          <span key={pid} className="rounded bg-panel px-1.5 py-0.5 text-[11px]" title={`${title(p.agent)} · ${round.weapons[pid] ?? "sidearm"}`}>
                            <b style={{ color: agentColor(p.agent) }}>{p.name}</b> {round.weapons[pid] === "operator" ? "🎯" : ""}
                          </span>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
              <ol className="flex max-h-[420px] flex-col gap-1 overflow-y-auto pr-1 text-[13px]">
                {view.events.map((e, i) => (
                  <li key={i}>
                    <button onClick={() => setT(e.t)} className={`flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-slate-100 ${e.t <= t ? "" : "opacity-40"}`}>
                      <span className="w-10 flex-none font-semibold tabular-nums text-slate-500">{e.t.toFixed(0)}s</span>
                      <span className="mt-1.5 h-2 w-2 flex-none rounded-full" style={{ background: e.kind === "plant" || e.kind === "defuse" ? "#A78BFA" : e.mine ? THEM_C : OPP_C }} />
                      <span className="flex flex-col">
                        <span className="font-semibold">{e.text}</span>
                        <span className="text-xs text-slate-500">{e.sub}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
              <span className="text-xs text-slate-500">Dots are ability casts colored by role, with an arrow for aim. Dashed lines connect killer to victim.</span>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}

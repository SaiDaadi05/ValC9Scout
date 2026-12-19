"use client";

import { useEffect, useMemo, useState } from "react";
import { MapCanvas, type Layer, type Line, type Pt } from "./MapCanvas";
import { Card, Icon, SectionTitle } from "./ui";
import { useReplay } from "@/lib/useData";
import { AbilityName, AgentName, useIcons } from "@/lib/icons";
import { BUY_COLOR, BUY_LABEL, title } from "@/lib/format";
import type { OpSource, Replay, ReplayRound, TeamProfile } from "@/lib/types";
import type { Scope } from "@/lib/filters";

const THEM_C = "#FB7185";
const OPP_C = "#CBD5E1";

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
  const icons = useIcons();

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
      const ic = icons.ability(c[2]);
      casts.push({ u: c[4][0], v: c[4][1], r: ic ? 13 : 6, icon: ic?.src, color: team(c[1]) === tid ? "#FB718599" : "#33415599", title: `${c[0]}s ${nm(c[1])}: ${ic?.name ?? title(c[2])}` });
      if (c[5]) lines.push({ a: c[4], b: [c[4][0] + c[5][0] * 0.05, c[4][1] + c[5][1] * 0.05], color: team(c[1]) === tid ? THEM_C : OPP_C, width: 2, arrow: true });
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
      { id: "casts", kind: "dots", points: casts, color: "#7DD3FC", opacity: 0.95 },
      { id: "kills", kind: "dots", points: kills, color: THEM_C },
    ];
    if (round.plant?.uv && round.plant.t <= t) layers.push({ id: "plant", kind: "dots", points: [{ u: round.plant.uv[0], v: round.plant.uv[1], r: 14, color: "#F8FAFC", label: "SPIKE", title: `Planted at ${round.plant.t}s` }], color: "#F8FAFC" });
    const events = [
      ...round.kills.map((k) => ({ t: k[0], kind: "kill" as const, text: `${nm(k[1])} killed ${nm(k[2])}`, sub: k[3] ? title(k[3]) : "", mine: team(k[1]) === tid })),
      ...round.casts.filter((c) => c[3] === "ULTIMATE").map((c) => ({ t: c[0], kind: "ult" as const, text: `${nm(c[1])} used their ultimate`, sub: c[2], mine: team(c[1]) === tid })),
      ...(round.plant ? [{ t: round.plant.t, kind: "plant" as const, text: `Spike planted on ${round.plant.site ?? "?"}`, sub: nm(round.plant.by), mine: team(round.plant.by) === tid }] : []),
      ...(round.defuse ? [{ t: round.defuse.t, kind: "defuse" as const, text: "Spike defused", sub: nm(round.defuse.by), mine: team(round.defuse.by) === tid }] : []),
    ].sort((a, b) => a.t - b.t);
    const deadAt = new Map<string, number>();
    for (const k of round.kills) if (!deadAt.has(k[2])) deadAt.set(k[2], k[0]);
    return { layers, lines, events, deadAt, nm, team };
  }, [rep, round, t, tid, icons]);

  if (!games.length) return null;
  const opp = active ? Object.entries(rep?.teams ?? {}).find(([id]) => id !== tid) : undefined;
  return (
    <Card>
      <SectionTitle
        sub="Pick a round to replay every kill, ability and plant on the map. Click an event to jump to it."
        right={
          <select value={active?.gid} onChange={(e) => { setGid(e.target.value); setRn(null); setT(200); }} className="rounded-md border border-slate-200 bg-canvas px-2 py-1.5 text-[13px]">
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
                  style={{ background: won ? "#FB718526" : "#1A2438", color: won ? THEM_C : OPP_C, opacity: inScope || sel ? 1 : 0.3 }}
                >
                  {r.rn}
                  <span className="mt-0.5 h-1.5 w-5 rounded-full" style={{ background: BUY_COLOR[r.buy[tid]] }} />
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-400">
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm" style={{ background: "#FB718540" }} /> {them.team.name} won</span>
            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-slate-100" /> {opp?.[1]} won</span>
            <span>Bar under the number = {them.team.name}&apos;s buy</span>
            {matching.size < rep.rounds.length && <span>Faded rounds don&apos;t match the filters</span>}
          </div>
          <RoundStory rep={rep} round={round} tid={tid} />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="flex flex-col gap-3">
              <MapCanvas map={map} layers={view.layers} lines={view.lines} callouts />
              <div className="flex items-center gap-3">
                <button onClick={() => { if (t >= round.dur) setT(0); setPlaying((p) => !p); }} className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-400 text-[#0B1120]" aria-label={playing ? "Pause" : "Play"}>
                  <Icon name={playing ? "pause" : "play"} size={16} />
                </button>
                <input aria-label="Round time" type="range" min={0} max={Math.ceil(round.dur)} step={0.5} value={Math.min(t, round.dur)} onChange={(e) => { setT(+e.target.value); setPlaying(false); }} className="flex-1" />
                <span className="w-14 text-right font-display text-[18px] font-semibold tabular-nums">{clock(Math.min(t, round.dur))}</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-400">
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: THEM_C }} /> {them.team.name}</span>
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: OPP_C }} /> {opp?.[1]}</span>
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2" style={{ borderColor: "#CBD5E1" }} /> where a player died</span>
                <span className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed border-slate-400" /> shot from killer</span>
                <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-slate-300" /> ability icon where it was cast, arrow = aim</span>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(rep.teams).map(([id, name]) => {
                  const roster = Object.entries(rep.players).filter(([, p]) => p.team === id);
                  const alive = roster.filter(([pid]) => (view.deadAt.get(pid) ?? 1e9) > t).length;
                  const mine = id === tid;
                  return (
                    <div key={id} className="flex flex-col gap-1.5 rounded-lg bg-canvas p-2.5" style={{ boxShadow: `inset 0 3px 0 ${mine ? THEM_C : OPP_C}` }}>
                      <div className="flex items-baseline justify-between gap-1">
                        <span className="truncate text-[13px] font-semibold" style={{ color: mine ? THEM_C : OPP_C }}>{name}</span>
                        <span className="font-display text-[18px] font-bold tabular-nums text-slate-950" title="Players alive">{alive}</span>
                      </div>
                      <span className="text-[11.5px] text-slate-400">
                        {round.sides[id] === "attacker" ? "Attack" : "Defense"} · {BUY_LABEL[round.buy[id]]} · {(round.lv[id] ?? 0).toLocaleString()}
                      </span>
                      <ul className="flex flex-col gap-0.5">
                        {roster.map(([pid, p]) => {
                          const dead = (view.deadAt.get(pid) ?? 1e9) <= t;
                          const op = round.weapons[pid] === "operator" || round.opsrc?.[pid] === "m";
                          const src = round.opsrc?.[pid];
                          return (
                            <li key={pid} className={`flex items-center justify-between gap-1 text-[12px] ${dead ? "text-slate-400 line-through decoration-slate-500" : "text-slate-800"}`}>
                              <span className="flex min-w-0 items-center gap-1.5 truncate">
                                <AgentName name={p.agent} size={16} hideName /> {p.name}
                              </span>
                              {op && (
                                <span className="flex-none rounded bg-sky-400/15 px-1 text-[10px] font-semibold text-sky-300" title={src ? SRC_LABEL[src] : "Operator"}>
                                  OP{src === "a" || src === "m" ? "*" : ""}
                                </span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>
              <ol className="flex max-h-[440px] flex-col overflow-y-auto pr-1 text-[13px]">
                {view.events.map((e, i) => (
                  <li key={i}>
                    <button onClick={() => setT(e.t)} className={`flex w-full items-start gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-slate-100 ${e.t <= t ? "" : "opacity-35"}`}>
                      <span className="w-9 flex-none pt-px font-display text-[14px] font-semibold tabular-nums text-slate-500">{clock(e.t)}</span>
                      <span className="mt-0.5 flex-none" style={{ color: e.kind === "plant" || e.kind === "defuse" ? "#F8FAFC" : e.mine ? THEM_C : OPP_C }}>
                        <Icon name={e.kind === "kill" ? "target" : e.kind === "ult" ? "spark" : "flag"} size={15} />
                      </span>
                      <span className="flex flex-col">
                        <span className="font-medium text-slate-900">{e.text}</span>
                        {e.sub && (e.kind === "ult" ? <AbilityName name={e.sub} size={14} className="text-[12px] text-slate-400" /> : <span className="text-[12px] text-slate-400">{e.sub}</span>)}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
              {Object.values(round.opsrc ?? {}).some((x) => x === "a" || x === "m") && <span className="text-[11.5px] text-slate-400">OP* = Operator picked up, not bought (inferred from the feed).</span>}
            </div>
          </div>
        </>
      )}
    </Card>
  );
}

const SRC_LABEL: Record<OpSource, string> = {
  b: "Operator bought this round",
  k: "Operator kept from last round",
  a: "Operator picked up after last round (inferred)",
  m: "Operator picked up during this round (inferred)",
};

const WIN_TEXT: Record<string, string> = {
  opponentEliminated: "by killing everyone",
  bombExploded: "when the spike exploded",
  bombDefused: "by defusing the spike",
  timeExpired: "when time ran out",
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** One plain sentence per round: who won, how, and the moments that decided it. */
function RoundStory({ rep, round, tid }: { rep: Replay; round: ReplayRound; tid: string }) {
  const nm = (pid: string) => rep.players[pid]?.name ?? pid;
  const teamName = (id: string) => rep.teams[id] ?? "?";
  const other = Object.keys(rep.teams).find((id) => id !== tid) ?? "";
  const before = rep.rounds.filter((r) => r.rn < round.rn);
  const sc = (id: string) => before.filter((r) => r.win === id).length;
  const fb = round.kills[0];
  const winner = round.win;
  const loser = winner === tid ? other : tid;
  const left = Object.values(rep.players).filter((p) => p.team === winner).length - round.kills.filter((k) => rep.players[k[2]]?.team === winner).length;
  const parts = [
    `${teamName(winner)} (${round.sides[winner] === "attacker" ? "attack" : "defense"}, ${BUY_LABEL[round.buy[winner]].toLowerCase()}) won ${WIN_TEXT[round.wt ?? ""] ?? ""} against a ${BUY_LABEL[round.buy[loser]].toLowerCase()} at ${clock(round.dur)}, with ${Math.max(0, left)} alive.`,
    fb ? `First blood ${clock(fb[0])}: ${nm(fb[1])} on ${nm(fb[2])}${fb[3] ? ` (${title(fb[3])})` : ""}.` : "",
    round.plant ? `Spike down on ${round.plant.site ?? "?"} at ${clock(round.plant.t)} by ${nm(round.plant.by)}.` : "No plant.",
  ];
  const won = winner === tid;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-canvas px-4 py-3" style={{ boxShadow: `inset 3px 0 0 ${won ? THEM_C : OPP_C}` }}>
      <div className="flex flex-col">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">Round {round.rn}</span>
        <span className="font-display text-[22px] font-bold leading-none tabular-nums text-slate-950">
          <span style={{ color: THEM_C }}>{sc(tid)}</span>
          <span className="px-1 text-slate-400">–</span>
          {sc(other)}
        </span>
      </div>
      <p className="min-w-[260px] flex-1 text-[13.5px] leading-snug text-slate-700">{parts.filter(Boolean).join(" ")}</p>
    </div>
  );
}

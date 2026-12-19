"use client";

import { useMemo, useState } from "react";
import { Page } from "@/components/Page";
import { Bar, Callout, Card, Chip, SectionTitle, Segmented, TextLink } from "@/components/ui";
import { threeThings } from "@/lib/insights";
import { activePool, predictVeto } from "@/lib/veto";
import { pct, smoothWr, title } from "@/lib/format";
import type { GameRow, PoolRow, TeamProfile } from "@/lib/types";
import type { Scope } from "@/lib/filters";

const US = "#38BDF8";
const THEM = "#FB7185";

export default function PlanPage() {
  return (
    <Page href="/plan" title={({ them }) => `${them.team.name}: what to plan for`}>
      {({ us, them, league, scope, usScope }) => <Plan us={us} them={them} league={league} scope={scope} usScope={usScope} />}
    </Page>
  );
}

/** Map records from the games in scope; pick and ban counts stay season-wide. */
function poolOf(games: GameRow[], season: Record<string, PoolRow>) {
  const out: Record<string, PoolRow> = {};
  for (const g of games) {
    const p = (out[g.map] ??= { ...(season[g.map] ?? { picked: 0, banned: 0, oppPicked: 0, decider: 0 }), w: 0, l: 0, rw: 0, rl: 0, atkW: 0, atkL: 0, defW: 0, defL: 0 } as PoolRow);
    p[g.won ? "w" : "l"]++;
    p.rw += g.score;
    p.rl += g.oscore;
    p.atkW += g.atkW;
    p.atkL += g.atkL;
    p.defW += g.defW;
    p.defL += g.defL;
  }
  return out;
}

function Plan({ us, them, league, scope, usScope }: { us: TeamProfile; them: TeamProfile; league: Parameters<typeof threeThings>[1]; scope: Scope; usScope: Scope }) {
  const themPool = useMemo(() => poolOf(scope.games, them.pool), [scope, them]);
  const usPool = useMemo(() => poolOf(usScope.games, us.pool), [usScope, us]);
  const things = useMemo(() => threeThings(them, league, us), [them, league, us]);
  const [first, setFirst] = useState<"us" | "them">("us");
  const defaultPool = useMemo(() => activePool(us, them), [us, them]);
  const [poolEdit, setPoolEdit] = useState<{ key: string; maps: string[] } | null>(null);
  const poolKey = `${us.team.id}-${them.team.id}`;
  const pool = poolEdit?.key === poolKey ? poolEdit.maps : defaultPool;
  const [editing, setEditing] = useState(false);
  const allMaps = useMemo(() => [...new Set([...Object.keys(us.pool), ...Object.keys(them.pool)])].sort(), [us, them]);
  const veto = useMemo(() => predictVeto(us, them, first === "us", pool), [us, them, first, pool]);
  const h2h = useMemo(() => scope.games.filter((g) => g.oppId === us.team.id), [scope, us]);
  const maps = useMemo(() => {
    const all = new Set([...Object.keys(usPool), ...Object.keys(themPool)]);
    return [...all]
      .map((m) => ({ m, u: usPool[m], t: themPool[m] }))
      .filter((x) => (x.t?.w ?? 0) + (x.t?.l ?? 0) + (x.u?.w ?? 0) + (x.u?.l ?? 0) > 0)
      .sort((a, b) => (b.t ? b.t.w + b.t.l : 0) - (a.t ? a.t.w + a.t.l : 0));
  }, [usPool, themPool]);
  const recent = scope.games.slice(0, 8);
  const total = scope.games.length;
  const wins = scope.games.filter((g) => g.won).length;

  return (
    <>
      <div className="flex flex-col gap-2.5">
        <SectionTitle sub={`the biggest gaps between ${them.team.name} and everyone else`}>Three things to know</SectionTitle>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {things.map((t) => (
            <Card key={t.kind + t.label} accent={t.color}>
              <div className="flex items-center justify-between">
                <Chip color={t.color} tint={t.tint}>
                  {t.kind}
                </Chip>
                <TextLink href={t.href}>See evidence →</TextLink>
              </div>
              <div className="flex flex-wrap items-baseline gap-2.5">
                <span className="font-display text-[40px] font-bold leading-none tracking-tight" style={{ color: t.color }}>
                  {t.big}
                </span>
                <span className="font-display text-lg font-semibold text-slate-500">{t.label}</span>
              </div>
              <p className="leading-relaxed">{t.text}</p>
              <Callout color={t.color} tint={t.tint}>
                {t.action}
              </Callout>
            </Card>
          ))}
        </div>
      </div>

      <Card id="veto">
        <SectionTitle
          sub={`Bo3. Built from both teams' veto history (${them.veto.series} ${them.team.name} vetoes recorded)`}
          right={
            <Segmented
              value={first}
              onChange={setFirst}
              options={[
                { value: "us", label: `${us.team.name} bans first` },
                { value: "them", label: `${them.team.name} bans first` },
              ]}
            />
          }
        >
          Predicted veto
        </SectionTitle>
        <ol className="flex flex-wrap gap-2.5">
          {veto.map((v) => {
            const c = v.who === "us" ? US : v.who === "them" ? THEM : "#94A3B8";
            const bg = v.who === "us" ? "#38BDF826" : v.who === "them" ? "#FB718526" : "#1A2438";
            const team = v.who === "us" ? us.team.name : v.who === "them" ? them.team.name : "";
            return (
              <li
                key={v.step}
                className="flex min-w-[150px] flex-1 list-none flex-col gap-2 rounded-xl border p-3.5"
                style={{ background: bg, borderColor: `${c}33`, borderTop: `4px solid ${c}` }}
              >
                <span className="text-xs font-bold tracking-wide" style={{ color: c }}>
                  {v.step} · {v.who === "decider" ? "DECIDER" : `${team.toUpperCase()} ${v.action.toUpperCase()}`}
                </span>
                <span className="font-display text-xl font-bold">{title(v.map)}</span>
                {v.who === "us" ? (
                  <Chip color={c} solid>
                    Recommended
                  </Chip>
                ) : v.who === "them" ? (
                  <Chip color={c} tint="#0B1120">
                    {pct(v.confidence)} likely
                  </Chip>
                ) : (
                  <Chip color={c} tint="#0B1120">
                    Likely decider
                  </Chip>
                )}
                <span className="text-xs leading-snug text-slate-600">{v.why}</span>
                {v.who === "them" && v.alternatives.length > 0 && (
                  <span className="text-[11px] text-slate-500">
                    Else {v.alternatives.map((a) => `${title(a.map)} ${pct(a.p)}`).join(", ")}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setEditing((e) => !e)} className="rounded-lg border border-slate-300 bg-panel px-3.5 py-2 text-[13px] font-semibold hover:bg-slate-50">
            {editing ? "Done editing" : "Edit map pool"}
          </button>
          <span className="text-xs text-slate-500">
            Pool: {pool.map(title).join(", ")}
            {poolEdit?.key === poolKey ? " (edited)" : " (from both teams' latest vetoes)"}
          </span>
        </div>
        {editing && (
          <div className="flex flex-wrap gap-1.5">
            {allMaps.map((m) => {
              const on = pool.includes(m);
              return (
                <button
                  key={m}
                  onClick={() => setPoolEdit({ key: poolKey, maps: on ? pool.filter((x) => x !== m) : [...pool, m] })}
                  className={`rounded-full border px-3 py-1 text-[13px] font-semibold ${on ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 bg-panel text-slate-500"}`}
                >
                  {title(m)}
                </button>
              );
            })}
            <button onClick={() => setPoolEdit(null)} className="px-2 text-[13px] font-semibold text-teal-700">
              Reset
            </button>
          </div>
        )}
      </Card>

      {h2h.length > 0 && (
        <Card>
          <SectionTitle sub={`${h2h.filter((g) => !g.won).length}–${h2h.filter((g) => g.won).length} in maps for ${us.team.name}`}>Head to head</SectionTitle>
          <div className="flex flex-wrap gap-2.5">
            {h2h.map((g) => (
              <div key={g.gid} className="flex min-w-[170px] flex-1 flex-col gap-1 rounded-xl border p-3" style={{ borderColor: g.won ? "#FB718566" : "#38BDF866", background: g.won ? "#FB718526" : "#38BDF81F" }}>
                <span className="text-xs text-slate-500">{g.date} · {g.event.replace("VCT Americas - ", "")}</span>
                <span className="font-display text-lg font-bold">{title(g.map)}</span>
                <span className="font-semibold tabular-nums" style={{ color: g.won ? THEM : US }}>
                  {g.won ? them.team.name : us.team.name} won {Math.max(g.score, g.oscore)}–{Math.min(g.score, g.oscore)}
                </span>
                <span className="text-xs text-slate-500">
                  {g.pick === "us" ? `${them.team.name} pick` : g.pick === "them" ? `${us.team.name} pick` : g.pick === "decider" ? "Decider" : ""}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <SectionTitle sub={`map records${scope.labels.length ? ` (${scope.labels.join(", ")})` : ", all recorded matches"}; picks and bans from every veto`}>Map pool matchup</SectionTitle>
          <div className="overflow-x-auto">
            <table className="t min-w-[680px]">
              <thead>
                <tr>
                  <th>Map</th>
                  <th>{us.team.name}</th>
                  <th>{them.team.name}</th>
                  <th title="Their round win rate on attack / defense">Their atk / def</th>
                  <th>Their picks / bans</th>
                  <th>Edge</th>
                </tr>
              </thead>
              <tbody>
                {maps.map(({ m, u, t }) => {
                  const ue = u ? smoothWr(u.w, u.l) : 0.4;
                  const te = t ? smoothWr(t.w, t.l) : 0.4;
                  const small = (u ? u.w + u.l : 0) < 3 || (t ? t.w + t.l : 0) < 3;
                  const diff = ue - te;
                  const edge = Math.abs(diff) < 0.06 ? ["Even", "#94A3B8", "#1A2438"] : diff > 0 ? ["Our edge", US, "#38BDF826"] : ["Their edge", THEM, "#FB718526"];
                  return (
                    <tr key={m}>
                      <th className="font-semibold">{title(m)}</th>
                      <td>{u ? <Bar value={u.w} max={u.w + u.l} color={US} label={`${u.w}–${u.l}`} /> : <span className="text-slate-400">no maps</span>}</td>
                      <td>{t ? <Bar value={t.w} max={t.w + t.l} color={THEM} label={`${t.w}–${t.l}`} /> : <span className="text-slate-400">no maps</span>}</td>
                      <td className="tabular-nums">
                        {t ? (
                          <>
                            <span style={{ color: "#FB923C" }}>{pct(t.atkW / Math.max(1, t.atkW + t.atkL))}</span> /{" "}
                            <span style={{ color: "#60A5FA" }}>{pct(t.defW / Math.max(1, t.defW + t.defL))}</span>
                          </>
                        ) : (
                          "–"
                        )}
                      </td>
                      <td className="tabular-nums">
                        {t?.picked ?? 0} / {t?.banned ?? 0}
                      </td>
                      <td>
                        <Chip color={edge[1]} tint={edge[2]}>
                          {edge[0]}
                          {small ? " · small sample" : ""}
                        </Chip>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
        <Card>
          <SectionTitle sub={`${wins}–${total - wins} in maps overall`}>Recent results</SectionTitle>
          <ul className="flex flex-col gap-2">
            {recent.map((g) => (
              <li key={g.gid} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5">
                <span className={`flex h-8 w-8 flex-none items-center justify-center rounded-lg text-xs font-bold text-white ${g.won ? "bg-emerald-600" : "bg-rose-600"}`}>
                  {g.won ? "W" : "L"}
                </span>
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-semibold">
                    {title(g.map)} vs {g.opp}
                  </span>
                  <span className="truncate text-xs text-slate-500">
                    {g.date} · {g.event.replace("VCT Americas - ", "")}
                    {g.pick ? ` · ${g.pick === "us" ? "their pick" : g.pick === "them" ? "opponent pick" : "decider"}` : ""}
                  </span>
                </div>
                <span className="ml-auto font-display text-lg font-bold tabular-nums">
                  {g.score}–{g.oscore}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}

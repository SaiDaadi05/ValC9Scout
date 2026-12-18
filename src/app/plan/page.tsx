"use client";

import { useMemo, useState } from "react";
import { StepPage } from "@/components/StepPage";
import { Bar, Callout, Card, Chip, SectionTitle, Segmented, TextLink } from "@/components/ui";
import { threeThings } from "@/lib/insights";
import { predictVeto } from "@/lib/veto";
import { pct, smoothWr, title } from "@/lib/format";
import type { TeamProfile } from "@/lib/types";

const US = "#0369A1";
const THEM = "#BE123C";

export default function PlanPage() {
  return (
    <StepPage n={1} title={({ them }) => `${them.team.name}: what to plan for`}>
      {({ us, them, league }) => <Plan us={us} them={them} league={league} />}
    </StepPage>
  );
}

function Plan({ us, them, league }: { us: TeamProfile; them: TeamProfile; league: Parameters<typeof threeThings>[1] }) {
  const things = useMemo(() => threeThings(them, league, us), [them, league, us]);
  const [first, setFirst] = useState<"us" | "them">("us");
  const veto = useMemo(() => predictVeto(us, them, first === "us"), [us, them, first]);
  const maps = useMemo(() => {
    const all = new Set([...Object.keys(us.pool), ...Object.keys(them.pool)]);
    return [...all]
      .map((m) => ({ m, u: us.pool[m], t: them.pool[m] }))
      .filter((x) => (x.t?.w ?? 0) + (x.t?.l ?? 0) + (x.u?.w ?? 0) + (x.u?.l ?? 0) > 0)
      .sort((a, b) => (b.t ? b.t.w + b.t.l : 0) - (a.t ? a.t.w + a.t.l : 0));
  }, [us, them]);
  const recent = them.games.slice(0, 8);
  const total = them.games.length;
  const wins = them.games.filter((g) => g.won).length;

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
            const c = v.who === "us" ? US : v.who === "them" ? THEM : "#475569";
            const bg = v.who === "us" ? "#E0F2FE" : v.who === "them" ? "#FFF1F2" : "#F1F5F9";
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
                  <Chip color={c} tint="#fff">
                    {pct(v.confidence)} likely
                  </Chip>
                ) : (
                  <Chip color={c} tint="#fff">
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
      </Card>

      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <SectionTitle sub="map records and veto habits, all recorded matches">Map pool matchup</SectionTitle>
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
                  const edge = Math.abs(diff) < 0.06 ? ["Even", "#475569", "#F1F5F9"] : diff > 0 ? ["Our edge", US, "#E0F2FE"] : ["Their edge", THEM, "#FFF1F2"];
                  return (
                    <tr key={m}>
                      <th className="font-semibold">{title(m)}</th>
                      <td>{u ? <Bar value={u.w} max={u.w + u.l} color={US} label={`${u.w}–${u.l}`} /> : <span className="text-slate-400">no maps</span>}</td>
                      <td>{t ? <Bar value={t.w} max={t.w + t.l} color={THEM} label={`${t.w}–${t.l}`} /> : <span className="text-slate-400">no maps</span>}</td>
                      <td className="tabular-nums">
                        {t ? (
                          <>
                            <span style={{ color: "#EA580C" }}>{pct(t.atkW / Math.max(1, t.atkW + t.atkL))}</span> /{" "}
                            <span style={{ color: "#2563EB" }}>{pct(t.defW / Math.max(1, t.defW + t.defL))}</span>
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

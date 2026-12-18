"use client";

import { useMemo } from "react";
import { StepPage } from "@/components/StepPage";
import { Card, SectionTitle, Stacked, Stat } from "@/components/ui";
import { BUY_COLOR, BUY_LABEL, pct, title } from "@/lib/format";
import type { Buy, League, RoundRow, TeamProfile } from "@/lib/types";

const BUYS: Buy[] = ["pistol", "eco", "half", "full"];

export default function EconomyPage() {
  return (
    <StepPage n={5} title={({ them }) => `${them.team.name} economy`}>
      {({ them, us, league }) => <Economy them={them} us={us} league={league} />}
    </StepPage>
  );
}

function wr(rs: RoundRow[]) {
  return rs.length ? rs.filter((r) => r.won).length / rs.length : null;
}

function heat(v: number | null) {
  if (v === null) return "#F8FAFC";
  const a = Math.abs(v - 0.5) * 2;
  return v >= 0.5 ? `rgba(16,185,129,${0.12 + a * 0.6})` : `rgba(244,63,94,${0.12 + a * 0.6})`;
}

function Economy({ them, us, league }: { them: TeamProfile; us: TeamProfile; league: League | undefined }) {
  const R = them.rounds;
  const lg = (k: string) => league?.metrics[k]?.mean;
  const matrix = useMemo(
    () => BUYS.filter((b) => b !== "pistol").map((b) => ({ b, cells: BUYS.filter((o) => o !== "pistol").map((o) => R.filter((r) => r.buy === b && r.obuy === o)) })),
    [R],
  );
  const followUp = useMemo(() => {
    const out: { label: string; rounds: RoundRow[] }[] = [];
    const r2w = R.filter((r) => (r.rn === 2 || r.rn === 14) && r.after === true);
    const r2l = R.filter((r) => (r.rn === 2 || r.rn === 14) && r.after === false);
    out.push({ label: "Round after a pistol win", rounds: r2w }, { label: "Round after a pistol loss", rounds: r2l });
    const r3 = R.filter((r) => r.rn === 3 || r.rn === 15);
    out.push({ label: "Third round of the half", rounds: r3 });
    return out;
  }, [R]);
  const recent = them.games.slice(0, 10);
  const orderedGames = useMemo(
    () => recent.map((game) => ({ game, rounds: R.filter((r) => r.gid === game.gid) })).filter((x) => x.rounds.length),
    [recent, R],
  );

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Stat label="Pistol round win %" value={pct(them.metrics.pistol_wr)} sub={`league ${pct(lg("pistol_wr"))} · ${us.team.name} ${pct(us.metrics.pistol_wr)}`} color="#A855F7" />
        <Stat label="Win the round after a pistol win" value={pct(them.metrics.conv_after_pistol)} sub={`league ${pct(lg("conv_after_pistol"))}`} color="#B45309" />
        <Stat label="Break the bonus after a pistol loss" value={pct(them.metrics.break_after_pistol_loss)} sub={`league ${pct(lg("break_after_pistol_loss"))}`} color="#B45309" />
        <Stat label="Force-buy after a pistol loss" value={pct(them.metrics.force_after_pistol_loss)} sub={`league ${pct(lg("force_after_pistol_loss"))}`} color="#D97706" />
        <Stat label="Eco round win %" value={pct(them.metrics.eco_wr)} sub={`league ${pct(lg("eco_wr"))}`} color="#F59E0B" />
        <Stat label="Full buy vs eco win %" value={pct(them.metrics.anti_eco_wr)} sub={`league ${pct(lg("anti_eco_wr"))}`} color="#2563EB" />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <SectionTitle color="#F59E0B" sub="how often they are on each buy, and how often it wins">
            Buy types
          </SectionTitle>
          <table className="t">
            <thead>
              <tr>
                <th>Buy</th>
                <th>Attack share</th>
                <th>Attack win %</th>
                <th>Defense share</th>
                <th>Defense win %</th>
              </tr>
            </thead>
            <tbody>
              {BUYS.map((b) => {
                const a = R.filter((r) => r.side === "attacker");
                const d = R.filter((r) => r.side === "defender");
                const ab = a.filter((r) => r.buy === b);
                const db = d.filter((r) => r.buy === b);
                return (
                  <tr key={b}>
                    <th>
                      <span className="flex items-center gap-2 font-semibold">
                        <span className="h-3 w-3 rounded-full" style={{ background: BUY_COLOR[b] }} /> {BUY_LABEL[b]}
                      </span>
                    </th>
                    <td className="tabular-nums">{pct(ab.length / Math.max(1, a.length))}</td>
                    <td className="font-semibold tabular-nums" style={{ background: heat(wr(ab)) }}>
                      {pct(wr(ab))}
                    </td>
                    <td className="tabular-nums">{pct(db.length / Math.max(1, d.length))}</td>
                    <td className="font-semibold tabular-nums" style={{ background: heat(wr(db)) }}>
                      {pct(wr(db))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <span className="text-xs text-slate-500">Team loadout at barrier drop: eco under 6,000, half buy under 18,500, full buy above. Rounds 1 and 13 are pistols.</span>
        </Card>
        <Card>
          <SectionTitle color="#F59E0B" sub="their round win % by their buy (rows) and the opponent's buy (columns)">
            Buy against buy
          </SectionTitle>
          <table className="t">
            <thead>
              <tr>
                <th>Them \ Opponent</th>
                {BUYS.filter((b) => b !== "pistol").map((b) => (
                  <th key={b}>{BUY_LABEL[b]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.map(({ b, cells }) => (
                <tr key={b}>
                  <th className="font-semibold">{BUY_LABEL[b]}</th>
                  {cells.map((c, i) => (
                    <td key={i} className="text-center font-semibold tabular-nums" style={{ background: heat(c.length >= 5 ? wr(c) : null) }}>
                      {c.length >= 5 ? pct(wr(c)) : "–"}
                      <div className="text-[11px] font-normal text-slate-500">{c.length} rds</div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      <Card>
        <SectionTitle color="#F59E0B" sub="what they buy in the rounds that follow a pistol">
          After the pistol
        </SectionTitle>
        <div className="grid gap-4 md:grid-cols-3">
          {followUp.map((f) => (
            <div key={f.label} className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3.5">
              <span className="font-semibold">{f.label}</span>
              <Stacked parts={BUYS.map((b) => ({ label: BUY_LABEL[b], value: f.rounds.filter((r) => r.buy === b).length, color: BUY_COLOR[b] }))} height={14} />
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
                {BUYS.filter((b) => f.rounds.some((r) => r.buy === b)).map((b) => {
                  const rs = f.rounds.filter((r) => r.buy === b);
                  return (
                    <span key={b}>
                      <b style={{ color: BUY_COLOR[b] }}>{BUY_LABEL[b]}</b> {rs.length}× · won {pct(wr(rs))}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <SectionTitle color="#F59E0B" sub="each square is a round: color is their buy, a dark border means they won it">
          Economy flow, recent maps
        </SectionTitle>
        <div className="flex flex-col gap-2.5">
          {orderedGames.map(({ game, rounds }) => (
            <div key={game.gid} className="grid grid-cols-[180px_1fr] items-center gap-3 text-[13px] max-md:grid-cols-1">
              <span className="truncate">
                <b>{title(game.map)}</b> vs {game.opp} <span className="text-slate-500">{game.score}–{game.oscore}</span>
              </span>
              <div className="flex flex-wrap gap-[3px]">
                {[...rounds].sort((a, b) => a.rn - b.rn).map((r) => (
                  <span
                    key={r.rn}
                    title={`R${r.rn} ${r.side} · ${BUY_LABEL[r.buy]} vs ${BUY_LABEL[r.obuy]} · ${r.won ? "won" : "lost"}`}
                    className="flex h-6 w-6 items-center justify-center rounded text-[10px] font-bold text-white"
                    style={{ background: BUY_COLOR[r.buy], outline: r.won ? "2px solid #0F172A" : "none", outlineOffset: -2, opacity: r.won ? 1 : 0.55 }}
                  >
                    {r.rn}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-slate-500">
          {BUYS.map((b) => (
            <span key={b} className="flex items-center gap-1">
              <span className="h-3 w-3 rounded" style={{ background: BUY_COLOR[b] }} /> {BUY_LABEL[b]}
            </span>
          ))}
        </div>
      </Card>
    </>
  );
}

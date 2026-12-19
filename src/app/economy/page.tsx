"use client";

import { useMemo } from "react";
import { Page } from "@/components/Page";
import { Card, SectionTitle, Stacked, Stat } from "@/components/ui";
import { BUY_COLOR, BUY_LABEL, pct, title } from "@/lib/format";
import type { Buy, League, RoundRow, TeamProfile } from "@/lib/types";
import type { Scope } from "@/lib/filters";

const BUYS: Buy[] = ["pistol", "eco", "half", "full"];

export default function EconomyPage() {
  return (
    <Page href="/economy" title={({ them }) => `${them.team.name} economy`}>
      {({ them, us, league, scope, usScope }) => <Economy them={them} us={us} league={league} scope={scope} usScope={usScope} />}
    </Page>
  );
}

function wr(rs: RoundRow[]) {
  return rs.length ? rs.filter((r) => r.won).length / rs.length : null;
}

function heat(v: number | null) {
  if (v === null) return "transparent";
  // one hue: the higher the win rate, the stronger the blue
  return `rgba(56,189,248,${Math.max(0, v - 0.2) * 0.55})`;
}

/** Economy rates computed from whichever rounds are in scope. */
function econ(R: RoundRow[]) {
  const after = (won: boolean) => R.filter((r) => (r.rn === 2 || r.rn === 14) && r.after === won);
  const lossNext = after(false);
  return {
    pistol: wr(R.filter((r) => r.buy === "pistol")),
    conv: wr(after(true)),
    brk: wr(lossNext),
    force: lossNext.length ? lossNext.filter((r) => r.buy === "half" || r.buy === "full").length / lossNext.length : null,
    eco: wr(R.filter((r) => r.buy === "eco")),
    anti: wr(R.filter((r) => r.buy === "full" && r.obuy === "eco")),
  };
}

function Economy({ us, league, scope, usScope }: { them: TeamProfile; us: TeamProfile; league: League | undefined; scope: Scope; usScope: Scope }) {
  const R = scope.rounds;
  const e = useMemo(() => econ(R), [R]);
  const ue = useMemo(() => econ(usScope.rounds), [usScope]);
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
  const recent = scope.games.slice(0, 10);
  const orderedGames = useMemo(
    () => recent.map((game) => ({ game, rounds: R.filter((r) => r.gid === game.gid) })).filter((x) => x.rounds.length),
    [recent, R],
  );

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Stat label="Pistol win" value={pct(e.pistol)} sub={`League ${pct(lg("pistol_wr"))} · ${us.team.name} ${pct(ue.pistol)}`} />
        <Stat label="Bonus round win" value={pct(e.conv)} sub={`League ${pct(lg("conv_after_pistol"))}`} />
        <Stat label="Bonus broken" value={pct(e.brk)} sub={`League ${pct(lg("break_after_pistol_loss"))}`} />
        <Stat label="Force after pistol loss" value={pct(e.force)} sub={`League ${pct(lg("force_after_pistol_loss"))}`} />
        <Stat label="Eco win" value={pct(e.eco)} sub={`League ${pct(lg("eco_wr"))}`} />
        <Stat label="Anti-eco win" value={pct(e.anti)} sub={`League ${pct(lg("anti_eco_wr"))}`} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <SectionTitle sub="Team loadout at barrier drop: eco under 6,000, half buy under 18,500, full buy above. Rounds 1 and 13 are pistols.">Buy types</SectionTitle>
          <div className="overflow-x-auto">
          <table className="t min-w-[520px]">
            <thead>
              <tr>
                <th>Buy</th>
                <th>Atk share</th>
                <th>Atk win</th>
                <th>Def share</th>
                <th>Def win</th>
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
                      <span className="whitespace-nowrap font-medium">{BUY_LABEL[b]}</span>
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
          </div>
        </Card>
        <Card>
          <SectionTitle sub="Their round win % by their buy (rows) and the opponent's buy (columns)">Buy vs buy</SectionTitle>
          <table className="t">
            <thead>
              <tr>
                <th>Them \ Opp.</th>
                {BUYS.filter((b) => b !== "pistol").map((b) => (
                  <th key={b}>{BUY_LABEL[b]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrix.map(({ b, cells }) => (
                <tr key={b}>
                  <th className="whitespace-nowrap font-semibold">{BUY_LABEL[b]}</th>
                  {cells.map((c, i) => (
                    <td key={i} title={`${c.length} rounds`} className="text-center font-semibold tabular-nums" style={{ background: heat(c.length >= 5 ? wr(c) : null) }}>
                      {c.length >= 5 ? pct(wr(c)) : "–"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      <Card>
        <SectionTitle>After the pistol</SectionTitle>
        <div className="grid gap-4 md:grid-cols-3">
          {followUp.map((f) => (
            <div key={f.label} className="flex flex-col gap-2.5 rounded-lg bg-canvas p-3.5">
              <span className="text-[13px] font-medium">{f.label}</span>
              <Stacked parts={BUYS.map((b) => ({ label: BUY_LABEL[b], value: f.rounds.filter((r) => r.buy === b).length, color: BUY_COLOR[b] }))} height={14} />
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
                {BUYS.filter((b) => f.rounds.some((r) => r.buy === b)).map((b) => {
                  const rs = f.rounds.filter((r) => r.buy === b);
                  return (
                    <span key={b}>
                      <span className="mr-1 inline-block h-2 w-2 rounded-sm" style={{ background: BUY_COLOR[b] }} />
                      {BUY_LABEL[b]} {rs.length}× <span className="text-slate-400">· {pct(wr(rs))} won</span>
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <SectionTitle
          sub="Each square is a round, shaded by their buy. Bright squares were won, faded ones lost."
          right={
            <div className="flex flex-wrap gap-3 text-[12px] text-slate-400">
              {BUYS.map((b) => (
                <span key={b} className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: BUY_COLOR[b] }} /> {BUY_LABEL[b]}
                </span>
              ))}
            </div>
          }
        >
          Recent maps, round by round
        </SectionTitle>
        <div className="flex flex-col gap-2.5">
          {orderedGames.map(({ game, rounds }) => (
            <div key={game.gid} className="grid grid-cols-[180px_1fr] items-center gap-3 text-[13px] max-md:grid-cols-1">
              <span className="truncate">
                <span className="font-medium">{title(game.map)}</span> <span className="text-slate-400">vs</span> {game.opp} <span className="text-slate-400">{game.score}–{game.oscore}</span>
              </span>
              <div className="flex flex-wrap gap-[3px]">
                {[...rounds].sort((a, b) => a.rn - b.rn).map((r) => (
                  <span
                    key={r.rn}
                    title={`R${r.rn} ${r.side} · ${BUY_LABEL[r.buy]} vs ${BUY_LABEL[r.obuy]} · ${r.won ? "won" : "lost"}`}
                    className="flex h-6 w-6 items-center justify-center rounded text-[10px] font-semibold text-white"
                    style={{ background: BUY_COLOR[r.buy], opacity: r.won ? 1 : 0.3 }}
                  >
                    {r.rn}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}

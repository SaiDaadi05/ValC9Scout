"use client";

import { useMemo } from "react";
import { useMatch } from "./MatchContext";
import { Icon } from "./ui";
import type { NavPage } from "./nav";
import { scopeOf, type Scope } from "@/lib/filters";
import { pct, title } from "@/lib/format";
import type { TeamProfile } from "@/lib/types";

/** A grounded example answer from the rounds in scope, so the preview reflects the filters. */
export function exampleAnswer(them: TeamProfile, scope: Scope): string {
  const rs = scope.rounds;
  if (!rs.length) return "No rounds match these filters, so there is nothing to answer from. Widen the filters on the left.";
  const atk = rs.filter((r) => r.side === "attacker");
  const def = rs.filter((r) => r.side === "defender");
  const sites = new Map<string, number>();
  for (const r of atk) if (r.plant) sites.set(r.plant, (sites.get(r.plant) ?? 0) + 1);
  const top = [...sites.entries()].sort((a, b) => b[1] - a[1])[0];
  const planted = atk.filter((r) => r.plant).length;
  const opDef = def.filter((r) => r.op > 0).length;
  const holders = new Map<string, number>();
  for (const r of def) for (const p of r.oph ?? []) holders.set(p, (holders.get(p) ?? 0) + 1);
  const holder = [...holders.entries()].sort((a, b) => b[1] - a[1])[0];
  const won = rs.filter((r) => r.won).length;
  const where = scope.map ? ` on ${title(scope.map)}` : "";
  const lines = [
    `In these ${rs.length} rounds${where} ${them.team.name} won ${pct(won / rs.length)}.`,
    top && atk.length ? `On attack they plant ${top[0]} most (${top[1]} of ${planted} plants).` : "",
    def.length ? `On defense they have an Operator in ${pct(opDef / def.length)} of rounds${holder ? `, usually ${them.names[holder[0]] ?? "one player"}` : ""}.` : "",
  ];
  return lines.filter(Boolean).join(" ");
}

export function CoachPanel({ page, onClose }: { page: NavPage; onClose: () => void }) {
  const { them, filters } = useMatch();
  const scope = useMemo(() => (them ? scopeOf(them, filters, page.filters, { singleMap: page.singleMap }) : null), [them, filters, page]);
  const prompts = them && scope ? page.prompts(them.team.name, scope.map ? title(scope.map) : "their best map") : [];
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3.5">
        <span className="text-sky-400">
          <Icon name="spark" size={18} />
        </span>
        <span className="text-[14px] font-semibold">Ask AI</span>
        <span className="text-[11px] text-slate-400">Preview</span>
        <button onClick={onClose} aria-label="Close" className="ml-auto rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800">
          <Icon name="x" size={16} />
        </button>
      </div>
      <div className="scroll-thin flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4">
        {them && scope && prompts[0] && (
          <>
            <div className="max-w-[90%] self-end rounded-2xl rounded-br-sm bg-slate-200 px-3.5 py-2 text-[13px] text-slate-950">{prompts[0]}</div>
            <div className="rounded-2xl rounded-tl-sm bg-canvas px-3.5 py-3 text-[13px] leading-relaxed text-slate-700">{exampleAnswer(them, scope)}</div>
          </>
        )}
        <div className="mt-auto flex flex-col gap-1.5">
          {prompts.slice(1).map((p) => (
            <button key={p} disabled className="cursor-not-allowed rounded-lg bg-canvas px-3 py-2 text-left text-[12.5px] text-slate-500">
              {p}
            </button>
          ))}
        </div>
      </div>
      <div className="border-t border-slate-100 p-3">
        <div className="flex items-center gap-2 rounded-xl bg-canvas p-1.5">
          <input disabled aria-label="Ask AI" placeholder="Live chat comes in the next build" className="min-w-0 flex-1 bg-transparent px-2 py-1.5 text-[13px] outline-none placeholder:text-slate-400" />
          <button disabled className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-400/40 text-[#0B1120]" aria-label="Send">
            <Icon name="send" size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

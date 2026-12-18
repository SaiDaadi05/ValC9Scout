"use client";

import { useMemo, useRef, useState } from "react";
import { StepPage } from "@/components/StepPage";
import { MapCanvas } from "@/components/MapCanvas";
import { Card, Chip, Icon, SectionTitle } from "@/components/ui";
import { pct, title } from "@/lib/format";
import type { TeamProfile } from "@/lib/types";

const PEN_COLORS = ["#E11D48", "#2563EB", "#16A34A", "#F59E0B", "#0F172A"];

export default function CoachPage() {
  return (
    <StepPage n={8} title={({ them }) => `Coach AI: plan against ${them.team.name}`}>
      {({ them, us }) => <Coach them={them} us={us} />}
    </StepPage>
  );
}

function exampleAnswer(them: TeamProfile, map: string) {
  const atk = them.rounds.filter((r) => r.m === map && r.side === "attacker");
  const sites = new Map<string, number>();
  for (const r of atk) if (r.plant) sites.set(r.plant, (sites.get(r.plant) ?? 0) + 1);
  const top = [...sites.entries()].sort((a, b) => b[1] - a[1])[0];
  const op = them.operator.byMapSide.find((x) => x.map === map && x.side === "defender");
  const holder = them.operator.holders[0];
  const lines = [
    top ? `On ${title(map)} attack, ${them.team.name} plant ${top[0]} most often (${top[1]} of ${atk.filter((r) => r.plant).length} plants).` : "",
    op ? `On defense they have an Operator in ${pct(op.op / Math.max(1, op.rounds))} of rounds${holder ? `, almost always ${holder.name}` : ""}.` : "",
    "Counter: default with info utility, then hit the other site late once their rotations commit.",
  ];
  return lines.filter(Boolean).join(" ");
}

function Board({ map }: { map: string }) {
  const [strokes, setStrokes] = useState<{ c: string; pts: [number, number][] }[]>([]);
  const [color, setColor] = useState(PEN_COLORS[0]);
  const drawing = useRef(false);
  const ref = useRef<SVGSVGElement>(null);
  const pos = (e: React.PointerEvent): [number, number] => {
    const r = ref.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 1000, ((e.clientY - r.top) / r.height) * 1000];
  };
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 text-[13px] font-semibold">
          <Icon name="pen" size={16} /> Pen
        </span>
        {PEN_COLORS.map((c) => (
          <button key={c} onClick={() => setColor(c)} aria-label={`Pen color ${c}`} className="h-7 w-7 rounded-full border-2" style={{ background: c, borderColor: c === color ? "#0F172A" : "#fff", boxShadow: "0 0 0 1px #CBD5E1" }} />
        ))}
        <button onClick={() => setStrokes((s) => s.slice(0, -1))} className="rounded-lg border border-slate-300 px-3 py-1 text-[13px] font-semibold">
          Undo
        </button>
        <button onClick={() => setStrokes([])} className="rounded-lg border border-slate-300 px-3 py-1 text-[13px] font-semibold">
          Clear
        </button>
      </div>
      <div className="relative">
        <MapCanvas map={map} />
        <svg
          ref={ref}
          viewBox="0 0 1000 1000"
          className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
          onPointerDown={(e) => {
            drawing.current = true;
            (e.target as Element).setPointerCapture(e.pointerId);
            setStrokes((s) => [...s, { c: color, pts: [pos(e)] }]);
          }}
          onPointerMove={(e) => {
            if (!drawing.current) return;
            const p = pos(e);
            setStrokes((s) => {
              const last = s[s.length - 1];
              return [...s.slice(0, -1), { ...last, pts: [...last.pts, p] }];
            });
          }}
          onPointerUp={() => (drawing.current = false)}
        >
          {strokes.map((s, i) => (
            <polyline key={i} points={s.pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={s.c} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
          ))}
        </svg>
      </div>
    </div>
  );
}

function Coach({ them, us }: { them: TeamProfile; us: TeamProfile }) {
  const maps = useMemo(() => {
    const c = new Map<string, number>();
    for (const g of them.games) c.set(g.map, (c.get(g.map) ?? 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1]).map(([m]) => m);
  }, [them]);
  const [map, setMap] = useState(maps[0] ?? "ascent");
  const prompts = [
    `How does ${them.team.name} play the Operator on ${title(map)} defense?`,
    `Draw a counter to their most common ${title(map)} attack.`,
    `Which ${them.team.name} player should we target on pistol rounds?`,
    `What should ${us.team.name} ban first, and why?`,
    `When do they use their ultimates on retakes?`,
  ];
  return (
    <>
      <div className="flex items-center gap-3 rounded-2xl border border-violet-200 bg-violet-50 px-5 py-4 text-violet-900">
        <Icon name="spark" />
        <span>
          <b>Coach AI arrives in the next build.</b> It will answer questions from this scouting data and draw tactics and counters on the map. Below is a preview of how it will look, plus a tactic board you can already draw on.
        </span>
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <Card className="min-h-[640px]">
          <SectionTitle color="#8B5CF6" right={<Chip color="#7C3AED" tint="#F5F3FF">Preview</Chip>}>
            Ask about {them.team.name}
          </SectionTitle>
          <div className="flex flex-1 flex-col gap-3 overflow-y-auto">
            <div className="max-w-[85%] self-end rounded-2xl rounded-br-sm bg-violet-600 px-4 py-2.5 text-white">{prompts[0]}</div>
            <div className="flex max-w-[92%] gap-2.5">
              <span className="mt-1 flex h-8 w-8 flex-none items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white">
                <Icon name="spark" size={16} />
              </span>
              <div className="flex flex-col gap-2 rounded-2xl rounded-tl-sm bg-slate-100 px-4 py-3 leading-relaxed">
                <span>{exampleAnswer(them, map)}</span>
                <span className="text-xs text-slate-500">Example answer written from the stats on the other pages. Coach AI will cite the rounds it used.</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {prompts.slice(1).map((p) => (
              <button key={p} disabled className="cursor-not-allowed rounded-full border border-violet-200 bg-white px-3 py-1.5 text-left text-[13px] text-violet-800 opacity-80">
                {p}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 p-2">
            <input disabled placeholder="Ask Coach AI anything about this matchup (coming soon)" className="flex-1 bg-transparent px-2 py-1.5 outline-none placeholder:text-slate-400" />
            <button disabled className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-300 text-white" aria-label="Send">
              <Icon name="send" size={16} />
            </button>
          </div>
        </Card>
        <Card>
          <SectionTitle color="#8B5CF6" sub="draw your counter-plan on the map" right={
            <select value={map} onChange={(e) => setMap(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[13px]">
              {maps.map((m) => (
                <option key={m} value={m}>
                  {title(m)}
                </option>
              ))}
            </select>
          }>
            Tactic board
          </SectionTitle>
          <Board key={map} map={map} />
        </Card>
      </div>
    </>
  );
}

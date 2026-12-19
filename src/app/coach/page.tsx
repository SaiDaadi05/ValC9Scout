"use client";

import { useRef, useState } from "react";
import { Page } from "@/components/Page";
import { MapCanvas } from "@/components/MapCanvas";
import { Card, Icon, SectionTitle } from "@/components/ui";
import { title } from "@/lib/format";
import type { TeamProfile } from "@/lib/types";
import type { Scope } from "@/lib/filters";
import { useMatch } from "@/components/MatchContext";

const PEN_COLORS = ["#FB7185", "#60A5FA", "#4ADE80", "#F59E0B", "#F1F5F9"];

export default function CoachPage() {
  return (
    <Page href="/coach" title={({ them }) => `Plan against ${them.team.name}`}>
      {({ them, scope }) => <Coach them={them} scope={scope} />}
    </Page>
  );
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
          <button key={c} onClick={() => setColor(c)} aria-label={`Pen color ${c}`} className="h-7 w-7 rounded-full border-2" style={{ background: c, borderColor: c === color ? "#F1F5F9" : "#111A2D", boxShadow: "0 0 0 1px #475569" }} />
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

function Coach({ them, scope }: { them: TeamProfile; scope: Scope }) {
  const { coachOpen, setCoachOpen } = useMatch();
  const map = scope.map ?? "ascent";
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <Card>
        <SectionTitle color="#A78BFA" sub={`draw your counter-plan on ${title(map)}; pick the map in the panel on the left`}>
          Tactic board
        </SectionTitle>
        <Board key={map} map={map} />
      </Card>
      <div className="flex flex-col gap-4">
        <Card>
          <SectionTitle color="#A78BFA">Coach AI</SectionTitle>
          <p className="text-[13px] leading-relaxed text-slate-600">
            Coach AI lives in the panel on the right of every tab, so it always sees the page and filters you are looking at. In the next build it will answer from this scouting data and draw its counter-plans straight onto this board.
          </p>
          {!coachOpen && (
            <button onClick={() => setCoachOpen(true)} className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-[13px] font-semibold text-white">
              <Icon name="spark" size={16} /> Open Coach AI
            </button>
          )}
        </Card>
        <Card>
          <SectionTitle color="#A78BFA">{title(map)} quick facts</SectionTitle>
          <span className="text-[13px] text-slate-600">
            {them.team.name} are {them.pool[map] ? `${them.pool[map].w}–${them.pool[map].l}` : "unplayed"} here, {scope.rounds.length} rounds scouted.
          </span>
        </Card>
      </div>
    </div>
  );
}

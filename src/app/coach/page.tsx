"use client";

import { useRef, useState } from "react";
import { Page } from "@/components/Page";
import { MapCanvas } from "@/components/MapCanvas";
import { Card, Icon } from "@/components/ui";

import type { TeamProfile } from "@/lib/types";
import type { Scope } from "@/lib/filters";

const PEN_COLORS = ["#38BDF8", "#F1F5F9", "#FB7185"];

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

function Coach({ scope }: { them: TeamProfile; scope: Scope }) {
  const map = scope.map ?? "ascent";
  return (
    <Card className="max-w-[1000px]">
      <Board key={map} map={map} />
    </Card>
  );
}

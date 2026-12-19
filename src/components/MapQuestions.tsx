"use client";

import { useMemo } from "react";
import { Card, Chip, SectionTitle } from "./ui";
import { useMapMeta } from "@/lib/useData";
import { zoneOf } from "@/lib/zones";
import { agentColor, num, pct, title } from "@/lib/format";
import type { RoundRow, Spatial, TeamProfile } from "@/lib/types";

export interface Question {
  id: string;
  side: "attacker" | "defender";
  text: string;
  from: number;
  to: number;
  label: string;
}

export const QUESTIONS: Question[] = [
  { id: "d1", side: "defender", text: "How do they set up on defense?", from: -30, to: 15, label: "0–15s" },
  { id: "d2", side: "defender", text: "Where do they fight for space?", from: 15, to: 40, label: "15–40s" },
  { id: "d3", side: "defender", text: "How do they retake or hold?", from: 40, to: 130, label: "40s+" },
  { id: "a1", side: "attacker", text: "What do they do in the first 15 seconds?", from: -30, to: 15, label: "0–15s" },
  { id: "a2", side: "attacker", text: "Where do they take map control?", from: 15, to: 40, label: "15–40s" },
  { id: "a3", side: "attacker", text: "Where and when do they plant?", from: 40, to: 130, label: "40s+" },
];

export function QuestionList({ active, onPick }: { active: string | null; onPick: (q: Question) => void }) {
  return (
    <div className="flex flex-col gap-3">
      {(["defender", "attacker"] as const).map((side) => (
        <div key={side} className="flex flex-col gap-1.5">
          <span className="text-[11px] font-bold tracking-wider" style={{ color: side === "attacker" ? "#FB923C" : "#60A5FA" }}>
            {side === "attacker" ? "ATTACK" : "DEFENSE"}
          </span>
          {QUESTIONS.filter((q) => q.side === side).map((q) => {
            const on = q.id === active;
            return (
              <button
                key={q.id}
                onClick={() => onPick(q)}
                className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[13px] font-semibold transition-colors"
                style={on ? { borderColor: "#2DD4BF", background: "#2DD4BF26" } : { borderColor: "#334155", background: "transparent" }}
              >
                {q.text}
                <span className="whitespace-nowrap text-xs font-medium text-slate-500">{q.label}</span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function QuestionAnswer({ q, them, map, rounds }: { q: Question; them: TeamProfile; map: string; rounds: RoundRow[] }) {
  const { data: meta } = useMapMeta(map);
  const sp: Spatial | undefined = them.spatial[map];
  const ans = useMemo(() => {
    if (!sp) return null;
    const s = q.side === "attacker" ? 0 : 1;
    const inW = (t: number) => t >= q.from && t < q.to;
    const kills = sp.kills.filter((k) => k[3] === s);
    const deaths = sp.deaths.filter((k) => k[3] === s);
    const kw = kills.filter((k) => inW(k[2]));
    const dw = deaths.filter((k) => inW(k[2]));
    const share = (kw.length + dw.length) / Math.max(1, kills.length + deaths.length);
    const zones = new Map<string, number>();
    for (const k of [...kw, ...dw]) {
      const z = zoneOf(meta, k[0], k[1]);
      zones.set(z, (zones.get(z) ?? 0) + 1);
    }
    const zl = [...zones.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const nr = rounds.filter((r) => r.side === q.side).length;
    const util = new Map<string, { agent: string | null; ab: string; n: number }>();
    for (const c of sp.casts) {
      if (c[3] !== s || !inW(c[2]) || c[7] === "ULTIMATE") continue;
      const key = `${c[5]}|${c[4]}`;
      const x = util.get(key) ?? { agent: c[5], ab: c[4], n: 0 };
      x.n++;
      util.set(key, x);
    }
    const ul = [...util.values()].sort((a, b) => b.n - a.n).slice(0, 4);
    const plants = sp.plants.filter((p) => inW(p[2]));
    const sites = new Map<string, number>();
    for (const p of plants) if (p[3]) sites.set(p[3], (sites.get(p[3]) ?? 0) + 1);
    return { kw: kw.length, dw: dw.length, share, zl, nr, ul, plants, sites: [...sites.entries()].sort((a, b) => b[1] - a[1]) };
  }, [sp, q, meta, rounds]);
  if (!ans) return null;
  const totalZ = ans.zl.reduce((a, b) => a + b[1], 0) || 1;
  const kd = ans.dw ? ans.kw / ans.dw : ans.kw;
  return (
    <Card accent="#14B8A6">
      <Chip color="#2DD4BF" tint="#2DD4BF26">
        Answer
      </Chip>
      <SectionTitle color="#14B8A6">{q.text}</SectionTitle>
      <p className="leading-relaxed">
        On {q.side === "attacker" ? "attack" : "defense"}, {q.label}: <b>{pct(ans.share)}</b> of their fights happen here
        {ans.zl[0] ? (
          <>
            , most often around <b>{ans.zl[0][0]}</b>
          </>
        ) : null}
        , at <b>{num(kd, 2)}</b> kills per death.
        {q.id === "a3" && ans.sites.length > 0 && (
          <>
            {" "}
            Late plants go to <b>{ans.sites.map(([s, n]) => `${s} (${n})`).join(", ")}</b>.
          </>
        )}
      </p>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-slate-50 p-2">
          <div className="font-display text-xl font-bold">{num(kd, 2)}</div>
          <div className="text-xs text-slate-500">Kills : deaths</div>
        </div>
        <div className="rounded-xl bg-slate-50 p-2">
          <div className="font-display text-xl font-bold">{pct(ans.share)}</div>
          <div className="text-xs text-slate-500">Of their fights</div>
        </div>
        <div className="rounded-xl bg-slate-50 p-2">
          <div className="font-display text-xl font-bold">{ans.nr}</div>
          <div className="text-xs text-slate-500">Rounds</div>
        </div>
      </div>
      <div className="flex flex-col gap-1.5 text-[13px]">
        <span className="font-semibold">Where the fights are</span>
        {ans.zl.map(([z, n]) => (
          <div key={z} className="flex justify-between">
            <span>{z}</span>
            <span className="font-semibold tabular-nums">{pct(n / totalZ)}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-1.5 text-[13px]">
        <span className="font-semibold">Utility they use in this window</span>
        {ans.ul.map((u) => (
          <div key={u.agent + u.ab} className="flex justify-between">
            <span>
              <b style={{ color: agentColor(u.agent) }}>{title(u.agent)}</b> · {title(u.ab)}
            </span>
            <span className="tabular-nums text-slate-600">{num(u.n / Math.max(1, ans.nr), 1)} per round</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

/** Kills above the line, deaths below, by second of the round. Shaded = selected window. */
export function RoundTimeline({ sp, side, from, to }: { sp: Spatial | undefined; side: "attacker" | "defender" | "both"; from: number; to: number }) {
  const W = 100;
  const bins = useMemo(() => {
    const k = new Array(W).fill(0);
    const d = new Array(W).fill(0);
    if (!sp) return { k, d };
    const ok = (s: 0 | 1) => side === "both" || (side === "attacker" ? s === 0 : s === 1);
    for (const x of sp.kills) if (ok(x[3]) && x[2] >= 0 && x[2] < W) k[Math.floor(x[2])]++;
    for (const x of sp.deaths) if (ok(x[3]) && x[2] >= 0 && x[2] < W) d[Math.floor(x[2])]++;
    return { k, d };
  }, [sp, side]);
  const max = Math.max(1, ...bins.k, ...bins.d);
  const H = 48;
  const lo = Math.max(0, from);
  const hi = Math.min(W, to);
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[13px] font-semibold">Round timeline · kills above the line, deaths below · shaded = selected window</span>
      <svg viewBox={`0 0 ${W * 6} ${H * 2 + 16}`} className="w-full">
        <rect x={lo * 6} y={0} width={(hi - lo) * 6} height={H * 2} fill="#2DD4BF33" opacity={0.6} />
        {bins.k.map((v, i) => (
          <rect key={`k${i}`} x={i * 6 + 0.5} y={H - (v / max) * H} width={5} height={(v / max) * H} fill="#4ADE80" />
        ))}
        {bins.d.map((v, i) => (
          <rect key={`d${i}`} x={i * 6 + 0.5} y={H} width={5} height={(v / max) * H} fill="#F87171" />
        ))}
        <line x1={0} x2={W * 6} y1={H} y2={H} stroke="#475569" strokeWidth={1} />
        {[0, 15, 40, 60, 100].map((t) => (
          <text key={t} x={Math.min(t * 6, W * 6 - 20)} y={H * 2 + 13} fontSize={11} fill="#94A3B8">
            {t}s
          </text>
        ))}
      </svg>
    </div>
  );
}

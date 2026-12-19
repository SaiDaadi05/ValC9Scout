"use client";

import type { ReactNode } from "react";
import { useMatch } from "./MatchContext";
import { Icon } from "./ui";
import type { NavPage } from "./nav";
import { BUYS, DEFAULT_FILTERS, effectiveMap, events, HALF_LABEL, mapsPlayed, SITUATION_LABEL, type FilterKey, type Filters, type Half, type Situation } from "@/lib/filters";
import { BUY_COLOR, BUY_LABEL, title } from "@/lib/format";
import type { Buy } from "@/lib/types";

function Group({ label, children, right }: { label: string; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between px-1">
        <span className="text-[11px] font-semibold tracking-wider text-slate-400">{label}</span>
        {right}
      </div>
      {children}
    </div>
  );
}

function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="grid rounded-lg border border-slate-200 bg-canvas p-0.5" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }} role="radiogroup" aria-label={label}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`rounded-md px-1.5 py-1.5 text-[12.5px] font-semibold transition-colors ${on ? "bg-slate-200 text-slate-950" : "text-slate-500 hover:text-slate-800"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function BuyChips({ value, onChange, label }: { value: Buy[]; onChange: (v: Buy[]) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {BUYS.map((b) => {
        const on = value.includes(b);
        return (
          <button
            key={b}
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== b) : [...value, b])}
            className="flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12.5px] font-semibold transition-colors"
            style={on ? { borderColor: BUY_COLOR[b], background: `${BUY_COLOR[b]}2E`, color: "#F8FAFC" } : { borderColor: "#334155", color: "#9AA8BC" }}
          >
            <span className="h-2 w-2 rounded-full" style={{ background: BUY_COLOR[b] }} />
            {BUY_LABEL[b]}
          </button>
        );
      })}
    </div>
  );
}

const selectCls = "w-full rounded-lg border border-slate-200 bg-canvas px-2.5 py-2 text-[13px] font-medium text-slate-800 outline-none focus:border-teal-400";

export function FilterPanel({ page }: { page: NavPage }) {
  const { them, filters: f, setFilters, resetFilters } = useMatch();
  const keys = page.filters;
  const has = (k: FilterKey) => keys.includes(k);
  if (!keys.length) {
    return (
      <p className="px-1 text-[12.5px] leading-relaxed text-slate-500">
        {page.href === "/unusual"
          ? "No filters here: this page compares full-season numbers with every team in the league, so both sides must use the same rounds."
          : "No filters on this page."}
      </p>
    );
  }
  if (!them) return <div className="h-40 animate-pulse rounded-xl bg-slate-100" />;
  const active = keys.filter((k) => JSON.stringify(f[k]) !== JSON.stringify(DEFAULT_FILTERS[k]) && !(k === "map" && page.singleMap)).length;
  const maps = mapsPlayed(them);
  const map = page.singleMap ? effectiveMap(them, f.map) : f.map;
  const set = (patch: Partial<Filters>) => setFilters(patch);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between px-1">
        <span className="flex items-center gap-1.5 text-[12px] font-bold tracking-wider text-slate-700">
          <Icon name="filter" size={14} /> FILTERS
          {active > 0 && <span className="rounded-full bg-teal-500 px-1.5 text-[11px] text-[#0B1120]">{active}</span>}
        </span>
        {active > 0 && (
          <button onClick={() => resetFilters(keys.filter((k) => k !== "map" || !page.singleMap))} className="flex items-center gap-1 text-[12px] font-semibold text-teal-300 hover:text-teal-200">
            <Icon name="reset" size={13} /> Reset
          </button>
        )}
      </div>

      {has("map") && (
        <Group label="MAP">
          <div className="flex flex-col gap-0.5">
            {!page.singleMap && (
              <button onClick={() => set({ map: "all" })} className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13px] ${map === "all" ? "bg-slate-200 font-semibold text-slate-950" : "text-slate-600 hover:bg-slate-100"}`}>
                All maps <span className="text-xs text-slate-400">{them.games.length}</span>
              </button>
            )}
            {maps.map(([m, n]) => {
              const won = them.pool[m]?.w ?? 0;
              const lost = them.pool[m]?.l ?? 0;
              return (
                <button key={m} onClick={() => set({ map: m })} className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13px] ${map === m ? "bg-slate-200 font-semibold text-slate-950" : "text-slate-600 hover:bg-slate-100"}`}>
                  {title(m)}
                  <span className="text-xs tabular-nums text-slate-400">
                    {won}–{lost} · {n}
                  </span>
                </button>
              );
            })}
          </div>
        </Group>
      )}

      {has("side") && (
        <Group label="SIDE">
          <Seg label="Side" value={f.side} onChange={(v) => set({ side: v })} options={[{ value: "both", label: "Both" }, { value: "attacker", label: "Attack" }, { value: "defender", label: "Defense" }]} />
        </Group>
      )}

      {has("buys") && (
        <Group label={`ROUND TYPE · ${them.team.name.toUpperCase()} BUY`}>
          <BuyChips label="Their buy" value={f.buys} onChange={(v) => set({ buys: v })} />
        </Group>
      )}

      {has("obuys") && (
        <Group label="OPPONENT'S BUY">
          <BuyChips label="Opponent buy" value={f.obuys} onChange={(v) => set({ obuys: v })} />
        </Group>
      )}

      {has("situation") && (
        <Group label="SITUATION">
          <select aria-label="Situation" value={f.situation} onChange={(e) => set({ situation: e.target.value as Situation })} className={selectCls}>
            {(Object.keys(SITUATION_LABEL) as Situation[]).map((s) => (
              <option key={s} value={s}>
                {SITUATION_LABEL[s]}
              </option>
            ))}
          </select>
        </Group>
      )}

      {has("result") && (
        <Group label="ROUND RESULT">
          <Seg label="Round result" value={f.result} onChange={(v) => set({ result: v })} options={[{ value: "all", label: "All" }, { value: "won", label: "Won" }, { value: "lost", label: "Lost" }]} />
        </Group>
      )}

      {has("half") && (
        <Group label="HALF">
          <Seg label="Half" value={f.half} onChange={(v) => set({ half: v as Half })} options={(Object.keys(HALF_LABEL) as Half[]).map((h) => ({ value: h, label: h === "all" ? "All" : h === "first" ? "1st" : h === "second" ? "2nd" : "OT" }))} />
        </Group>
      )}

      {(has("recent") || has("event")) && (
        <Group label="MATCHES">
          {has("recent") && (
            <select aria-label="Recent maps" value={f.recent} onChange={(e) => set({ recent: e.target.value as Filters["recent"] })} className={selectCls}>
              <option value="all">All {them.games.length} maps</option>
              {(["5", "10", "20", "40"] as const)
                .filter((n) => +n < them.games.length)
                .map((n) => (
                  <option key={n} value={n}>
                    Last {n} maps
                  </option>
                ))}
            </select>
          )}
          {has("event") && (
            <select aria-label="Event" value={f.event} onChange={(e) => set({ event: e.target.value })} className={selectCls}>
              <option value="all">Every event</option>
              {events(them).map((ev) => (
                <option key={ev} value={ev}>
                  {ev}
                </option>
              ))}
            </select>
          )}
        </Group>
      )}

      {has("player") && (
        <Group label="PLAYER">
          <select aria-label="Player" value={f.player} onChange={(e) => set({ player: e.target.value })} className={selectCls}>
            <option value="all">Whole team</option>
            {them.core.map((p) => (
              <option key={p} value={p}>
                {them.names[p]}
              </option>
            ))}
          </select>
        </Group>
      )}
    </div>
  );
}

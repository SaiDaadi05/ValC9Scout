"use client";

import { useState, type ReactNode } from "react";
import { useMatch } from "./MatchContext";
import { Icon } from "./ui";
import type { NavPage } from "./nav";
import { BUYS, DEFAULT_FILTERS, effectiveMap, events, HALF_LABEL, mapsPlayed, SITUATION_LABEL, type FilterKey, type Filters, type Half, type Situation } from "@/lib/filters";
import { BUY_LABEL, title } from "@/lib/format";
import type { Buy } from "@/lib/types";

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[12px] text-slate-400">{label}</span>
      {children}
    </div>
  );
}

function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="grid rounded-lg bg-canvas p-0.5" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }} role="radiogroup" aria-label={label}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`rounded-md px-1.5 py-1.5 text-[12.5px] font-medium transition-colors ${on ? "bg-slate-200 text-slate-950" : "text-slate-500 hover:text-slate-800"}`}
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
            className={`rounded-md px-2.5 py-1 text-[12.5px] font-medium transition-colors ${on ? "bg-sky-400 text-[#0B1120]" : "bg-canvas text-slate-500 hover:text-slate-800"}`}
          >
            {BUY_LABEL[b]}
          </button>
        );
      })}
    </div>
  );
}

const selectCls = "w-full rounded-lg border-0 bg-canvas px-2.5 py-2 text-[13px] text-slate-800 outline-none focus:ring-1 focus:ring-sky-400";

const MORE: FilterKey[] = ["obuys", "situation", "result", "half", "recent", "event", "player"];

export function FilterPanel({ page }: { page: NavPage }) {
  const { them, filters: f, setFilters, resetFilters } = useMatch();
  const keys = page.filters;
  const has = (k: FilterKey) => keys.includes(k);
  const isActive = (k: FilterKey) => JSON.stringify(f[k]) !== JSON.stringify(DEFAULT_FILTERS[k]) && !(k === "map" && page.singleMap);
  const moreActive = MORE.filter((k) => has(k) && isActive(k)).length;
  const [moreOpen, setMoreOpen] = useState(false);
  if (!keys.length) return null;
  if (!them) return <div className="h-40 animate-pulse rounded-xl bg-slate-100" />;
  const active = keys.filter(isActive).length;
  const maps = mapsPlayed(them);
  const map = page.singleMap ? effectiveMap(them, f.map) : f.map;
  const set = (patch: Partial<Filters>) => setFilters(patch);
  const hasMain = has("map") || has("side") || has("buys");
  const showMore = moreOpen || moreActive > 0 || !hasMain;
  const moreKeys = MORE.filter(has);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex h-5 items-center justify-between">
        <span className="text-[13px] font-semibold text-slate-900">Filters</span>
        {active > 0 && (
          <button onClick={() => resetFilters(keys.filter((k) => k !== "map" || !page.singleMap))} className="flex items-center gap-1 text-[12px] font-medium text-sky-400 hover:text-sky-300">
            <Icon name="reset" size={13} /> Reset
          </button>
        )}
      </div>

      {has("map") && (
        <Group label="Map">
          <select aria-label="Map" value={map} onChange={(e) => set({ map: e.target.value })} className={selectCls}>
            {!page.singleMap && <option value="all">All maps ({them.games.length})</option>}
            {maps.map(([m, n]) => (
              <option key={m} value={m}>
                {title(m)} ({n})
              </option>
            ))}
          </select>
        </Group>
      )}

      {has("side") && (
        <Group label="Side">
          <Seg label="Side" value={f.side} onChange={(v) => set({ side: v })} options={[{ value: "both", label: "Both" }, { value: "attacker", label: "Attack" }, { value: "defender", label: "Defense" }]} />
        </Group>
      )}

      {has("buys") && (
        <Group label="Round type">
          <BuyChips label="Round type" value={f.buys} onChange={(v) => set({ buys: v })} />
        </Group>
      )}

      {moreKeys.length > 0 && hasMain && (
        <button onClick={() => setMoreOpen((o) => !o)} aria-expanded={showMore} disabled={moreActive > 0} className="flex items-center gap-1.5 text-[12.5px] font-medium text-slate-500 hover:text-slate-800 disabled:hover:text-slate-500">
          <span className={`transition-transform ${showMore ? "" : "-rotate-90"}`}>
            <Icon name="chevron" size={14} />
          </span>
          More filters{moreActive > 0 && <span className="text-sky-400"> · {moreActive} on</span>}
        </button>
      )}

      {showMore && (
        <div className="flex flex-col gap-4">
          {has("obuys") && (
            <Group label="Opponent's buy">
              <BuyChips label="Opponent buy" value={f.obuys} onChange={(v) => set({ obuys: v })} />
            </Group>
          )}

          {has("situation") && (
            <Group label="Situation">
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
            <Group label="Result">
              <Seg label="Round result" value={f.result} onChange={(v) => set({ result: v })} options={[{ value: "all", label: "All" }, { value: "won", label: "Won" }, { value: "lost", label: "Lost" }]} />
            </Group>
          )}

          {has("half") && (
            <Group label="Half">
              <Seg label="Half" value={f.half} onChange={(v) => set({ half: v as Half })} options={(Object.keys(HALF_LABEL) as Half[]).map((h) => ({ value: h, label: h === "all" ? "All" : h === "first" ? "1st" : h === "second" ? "2nd" : "OT" }))} />
            </Group>
          )}

          {(has("recent") || has("event")) && (
            <Group label="Matches">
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
            <Group label="Player">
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
      )}
    </div>
  );
}

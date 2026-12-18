"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useIndex, useLeague, useTeam } from "@/lib/useData";
import type { Index, League, TeamProfile } from "@/lib/types";

interface MatchState {
  usId: string;
  themId: string;
  setUs: (id: string) => void;
  setThem: (id: string) => void;
  index: Index | undefined;
  us: TeamProfile | undefined;
  them: TeamProfile | undefined;
  league: League | undefined;
  error: string | undefined;
  loading: boolean;
}

const Ctx = createContext<MatchState | null>(null);

const DEFAULT_US = "79"; // Cloud9 (VCT Americas)
const DEFAULT_THEM = "96"; // G2 Esports

function stored(key: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  return window.localStorage.getItem(key) ?? fallback;
}

export function MatchProvider({ children }: { children: React.ReactNode }) {
  const [usId, setUsId] = useState(DEFAULT_US);
  const [themId, setThemId] = useState(DEFAULT_THEM);
  useEffect(() => {
    // Restore the last matchup after hydration so server and client render the same first frame.
    setUsId(stored("scout.us", DEFAULT_US));
    setThemId(stored("scout.them", DEFAULT_THEM));
  }, []);
  const setUs = useCallback((id: string) => {
    setUsId(id);
    window.localStorage.setItem("scout.us", id);
  }, []);
  const setThem = useCallback((id: string) => {
    setThemId(id);
    window.localStorage.setItem("scout.them", id);
  }, []);
  const index = useIndex();
  const us = useTeam(usId);
  const them = useTeam(themId);
  const league = useLeague(them.data?.team.circuit ?? null);
  const value = useMemo<MatchState>(
    () => ({
      usId, themId, setUs, setThem, index: index.data, us: us.data, them: them.data, league: league.data,
      error: index.error ?? them.error ?? us.error,
      loading: index.loading || them.loading || us.loading,
    }),
    [usId, themId, setUs, setThem, index, us, them, league],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useMatch() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useMatch outside MatchProvider");
  return v;
}

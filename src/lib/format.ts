const SPECIAL: Record<string, string> = { "kay/o": "KAY/O", kayo: "KAY/O" };

export function title(s: string | null | undefined): string {
  if (!s) return "Unknown";
  if (SPECIAL[s.toLowerCase()]) return SPECIAL[s.toLowerCase()];
  return s
    .replace(/-/g, " ")
    .split(" ")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ")
    .replace(/'/g, "’");
}

export const pct = (x: number | null | undefined, digits = 0) =>
  x === null || x === undefined || Number.isNaN(x) ? "–" : `${(x * 100).toFixed(digits)}%`;

export const num = (x: number | null | undefined, digits = 1) =>
  x === null || x === undefined || Number.isNaN(x) ? "–" : x.toFixed(digits);

export const ratio = (a: number, b: number) => (b ? a / b : 0);

export function fmtMetric(v: number | null | undefined, kind: "pct" | "sec" | "num") {
  if (v === null || v === undefined) return "–";
  if (kind === "pct") return pct(v);
  if (kind === "sec") return `${v.toFixed(0)}s`;
  return v.toFixed(1);
}

/** GRID slot -> the key a player presses. */
export const SLOT_KEY: Record<string, string> = { GRENADE: "C", ABILITY_1: "Q", ABILITY_2: "E", ULTIMATE: "X", PASSIVE: "P" };
export const SLOT_ORDER = ["GRENADE", "ABILITY_1", "ABILITY_2", "ULTIMATE"];

export const AGENT_ROLE: Record<string, string> = {
  jett: "Duelist", raze: "Duelist", reyna: "Duelist", phoenix: "Duelist", yoru: "Duelist", neon: "Duelist", iso: "Duelist", waylay: "Duelist",
  sova: "Initiator", breach: "Initiator", skye: "Initiator", "kay/o": "Initiator", fade: "Initiator", gekko: "Initiator", tejo: "Initiator",
  omen: "Controller", brimstone: "Controller", viper: "Controller", astra: "Controller", harbor: "Controller", clove: "Controller",
  sage: "Sentinel", cypher: "Sentinel", killjoy: "Sentinel", chamber: "Sentinel", deadlock: "Sentinel", vyse: "Sentinel", veto: "Sentinel",
};

export const ROLE_COLOR: Record<string, string> = {
  Duelist: "#E11D48",
  Initiator: "#0EA5E9",
  Controller: "#7C3AED",
  Sentinel: "#059669",
};

export function agentColor(agent: string | null | undefined) {
  return ROLE_COLOR[AGENT_ROLE[agent ?? ""] ?? ""] ?? "#64748B";
}

export const SIDE_COLOR = { attacker: "#EA580C", defender: "#2563EB" } as const;
export const SIDE_LABEL = { attacker: "Attack", defender: "Defense" } as const;

export const BUY_LABEL: Record<string, string> = { pistol: "Pistol", eco: "Eco", half: "Half buy", full: "Full buy" };
export const BUY_COLOR: Record<string, string> = { pistol: "#A855F7", eco: "#F59E0B", half: "#14B8A6", full: "#2563EB" };

export function smoothWr(w: number, l: number) {
  return (w + 2) / (w + l + 4);
}

export function plural(n: number, word: string, pluralWord?: string) {
  return `${n} ${n === 1 ? word : pluralWord ?? word + "s"}`;
}

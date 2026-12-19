import type { FilterKey } from "@/lib/filters";

export interface NavPage {
  href: string;
  title: string;
  sub: string;
  /** filters this page responds to */
  filters: readonly FilterKey[];
  /** page shows one map at a time, so "All maps" is not offered */
  singleMap?: boolean;
  /** questions the Coach AI panel suggests on this page */
  prompts: (them: string, map: string) => string[];
}

export interface NavSection {
  key: string;
  label: string;
  icon: string;
  color: string;
  pages: NavPage[];
}

const ROUND_FILTERS = ["side", "buys", "obuys", "situation", "result", "half"] as const;
const MATCH_FILTERS = ["recent", "event"] as const;

export const SECTIONS: NavSection[] = [
  {
    key: "overview",
    label: "Overview",
    icon: "grid",
    color: "#818CF8",
    pages: [
      {
        href: "/plan", title: "Game plan", sub: "Veto, map pool, three things to know", filters: [...MATCH_FILTERS],
        prompts: (t) => [`What should we ban first against ${t}?`, "Which map is our best pick?", `What changed in ${t}'s recent maps?`],
      },
      {
        href: "/unusual", title: "What's unusual", sub: "Them vs league vs us", filters: [],
        prompts: (t) => [`What is the most exploitable habit of ${t}?`, "Where are they below league average?"],
      },
      {
        href: "/brief", title: "One-page brief", sub: "Print or save as PDF", filters: [],
        prompts: () => ["Summarize this brief in five bullet points for the players."],
      },
    ],
  },
  {
    key: "maps",
    label: "Maps",
    icon: "map",
    color: "#2DD4BF",
    pages: [
      {
        href: "/war-room", title: "War room", sub: "Heatmaps and round replays", singleMap: true,
        filters: ["map", ...ROUND_FILTERS, ...MATCH_FILTERS, "player"],
        prompts: (t, m) => [`How do ${t} set up on ${m} defense?`, `Draw a counter to their most common ${m} attack.`, "Where do they take first contact?"],
      },
      {
        href: "/utility", title: "Utility lab", sub: "Every ability, when and where",
        filters: ["map", ...ROUND_FILTERS, ...MATCH_FILTERS, "player"],
        prompts: (t) => [`Which ${t} utility should we bait out first?`, "When do they use their ultimates on retakes?"],
      },
      {
        href: "/operator", title: "Operator report", sub: "Who buys it, where it kills",
        filters: ["map", ...ROUND_FILTERS, ...MATCH_FILTERS, "player"],
        prompts: (t, m) => [`How do we beat the Operator on ${m}?`, `Does ${t} buy the OP on low buys?`],
      },
    ],
  },
  {
    key: "economy",
    label: "Economy",
    icon: "coin",
    color: "#FBBF24",
    pages: [
      {
        href: "/economy", title: "Economy", sub: "Buys, pistols, conversions",
        filters: ["map", "side", "obuys", "half", ...MATCH_FILTERS],
        prompts: (t) => [`Should we force after losing pistol against ${t}?`, "How do they play their bonus rounds?"],
      },
    ],
  },
  {
    key: "players",
    label: "Players",
    icon: "user",
    color: "#38BDF8",
    pages: [
      {
        href: "/players", title: "Players to watch", sub: "Scout cards and the full table",
        filters: ["map", ...ROUND_FILTERS, ...MATCH_FILTERS],
        prompts: (t) => [`Which ${t} player should we target on pistol rounds?`, "Who takes their opening duels?"],
      },
    ],
  },
  {
    key: "coach",
    label: "Coach AI",
    icon: "spark",
    color: "#A78BFA",
    pages: [
      {
        href: "/coach", title: "Tactic board", sub: "Draw counters on the map", singleMap: true, filters: ["map"],
        prompts: (t, m) => [`Draw a retake for B on ${m} against ${t}.`, `Plan our pistol round on ${m}.`],
      },
    ],
  },
];

export const PAGES = SECTIONS.flatMap((s) => s.pages.map((p) => ({ ...p, section: s })));

export function pageFor(path: string) {
  return PAGES.find((p) => path === p.href || path.startsWith(p.href + "/")) ?? PAGES[0];
}

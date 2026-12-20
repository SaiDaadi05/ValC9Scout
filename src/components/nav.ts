import type { FilterKey } from "@/lib/filters";

export interface NavPage {
  href: string;
  title: string;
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
  pages: NavPage[];
}

const ROUND_FILTERS = ["side", "buys", "obuys", "situation", "result", "half"] as const;
const MATCH_FILTERS = ["recent", "event"] as const;

export const SECTIONS: NavSection[] = [
  {
    key: "overview",
    label: "Overview",
    icon: "grid",
    pages: [
      {
        href: "/plan", title: "Game plan", filters: [...MATCH_FILTERS],
        prompts: (t) => [`What should we ban first against ${t}?`, "Which map is our best pick?", `What changed in ${t}'s recent maps?`],
      },
      {
        href: "/unusual", title: "What's unusual", filters: [],
        prompts: (t) => [`What is the most exploitable habit of ${t}?`, "Where are they below league average?"],
      },
      {
        href: "/brief", title: "Brief", filters: [],
        prompts: () => ["Summarize this brief in five bullet points for the players."],
      },
    ],
  },
  {
    key: "maps",
    label: "Maps",
    icon: "map",
    pages: [
      {
        href: "/patterns", title: "Patterns", singleMap: true,
        filters: ["map", "side"],
        prompts: (t, m) => [`If ${t} win the opening duel on ${m}, where do they go?`, `How do ${t} rotate on ${m} defense?`, `How do ${t} react after a failed hit?`],
      },
      {
        href: "/war-room", title: "War room", singleMap: true,
        filters: ["map", ...ROUND_FILTERS, ...MATCH_FILTERS, "player"],
        prompts: (t, m) => [`How do ${t} set up on ${m} defense?`, `Draw a counter to their most common ${m} attack.`, "Where do they take first contact?"],
      },
      {
        href: "/utility", title: "Utility",
        filters: ["map", ...ROUND_FILTERS, ...MATCH_FILTERS, "player"],
        prompts: (t) => [`Which ${t} utility should we bait out first?`, "When do they use their ultimates on retakes?"],
      },
      {
        href: "/operator", title: "Operator",
        filters: ["map", ...ROUND_FILTERS, ...MATCH_FILTERS, "player"],
        prompts: (t, m) => [`How do we beat the Operator on ${m}?`, `Does ${t} buy the OP on low buys?`],
      },
    ],
  },
  {
    key: "economy",
    label: "Economy",
    icon: "coin",
    pages: [
      {
        href: "/economy", title: "Economy",
        filters: ["map", "side", "obuys", "half", ...MATCH_FILTERS],
        prompts: (t) => [`Should we force after losing pistol against ${t}?`, "How do they play their bonus rounds?"],
      },
    ],
  },
  {
    key: "players",
    label: "Players",
    icon: "user",
    pages: [
      {
        href: "/players", title: "Players",
        filters: ["map", ...ROUND_FILTERS, ...MATCH_FILTERS],
        prompts: (t) => [`Which ${t} player should we target on pistol rounds?`, "Who takes their opening duels?"],
      },
    ],
  },
  {
    key: "coach",
    label: "Coach",
    icon: "spark",
    pages: [
      {
        href: "/coach", title: "Tactic board", singleMap: true, filters: ["map"],
        prompts: (t, m) => [`Draw a retake for B on ${m} against ${t}.`, `Plan our pistol round on ${m}.`],
      },
    ],
  },
];

export const PAGES = SECTIONS.flatMap((s) => s.pages.map((p) => ({ ...p, section: s })));

export function pageFor(path: string) {
  return PAGES.find((p) => path === p.href || path.startsWith(p.href + "/")) ?? PAGES[0];
}

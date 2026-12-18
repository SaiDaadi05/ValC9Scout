export interface Step {
  href: string;
  n: number;
  title: string;
  sub: string;
  color: string;
  gradient: string;
}

export const STEPS: Step[] = [
  { href: "/plan", n: 1, title: "Game plan", sub: "Veto and 3 things to know", color: "#6366F1", gradient: "linear-gradient(115deg,#4338CA 0%,#7C3AED 100%)" },
  { href: "/war-room", n: 2, title: "Map war room", sub: "Heatmaps and round replays", color: "#14B8A6", gradient: "linear-gradient(115deg,#0F766E 0%,#0891B2 100%)" },
  { href: "/utility", n: 3, title: "Utility lab", sub: "Every ability, when and where", color: "#A855F7", gradient: "linear-gradient(115deg,#7E22CE 0%,#C026D3 100%)" },
  { href: "/operator", n: 4, title: "Operator report", sub: "Who buys it, where it kills", color: "#F43F5E", gradient: "linear-gradient(115deg,#BE123C 0%,#EA580C 100%)" },
  { href: "/economy", n: 5, title: "Economy", sub: "Buys, pistols, conversions", color: "#F59E0B", gradient: "linear-gradient(115deg,#B45309 0%,#D97706 100%)" },
  { href: "/unusual", n: 6, title: "What's unusual", sub: "Them vs league vs us", color: "#EC4899", gradient: "linear-gradient(115deg,#9D174D 0%,#DB2777 100%)" },
  { href: "/players", n: 7, title: "Players to watch", sub: "Scout cards", color: "#0EA5E9", gradient: "linear-gradient(115deg,#0369A1 0%,#0EA5E9 100%)" },
  { href: "/coach", n: 8, title: "Coach AI", sub: "Ask questions, draw counters", color: "#8B5CF6", gradient: "linear-gradient(115deg,#5B21B6 0%,#9333EA 100%)" },
];

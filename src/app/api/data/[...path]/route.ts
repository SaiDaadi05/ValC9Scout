import { readFile } from "node:fs/promises";
import path from "node:path";

const DATA_DIR = process.env.SCOUT_DATA_DIR ?? path.join(process.cwd(), "data", "generated");

// Only serve files the pipeline writes: index, teams, league, games and map images.
const ALLOWED = /^(index\.json|teams\/\d+\.json|league\/(vct|gc)\.json|games\/[A-Za-z0-9-]+\.json|maps\/[a-z]+\.(json|png))$/;

export async function GET(_req: Request, ctx: RouteContext<"/api/data/[...path]">) {
  const { path: parts } = await ctx.params;
  const rel = parts.join("/");
  if (!ALLOWED.test(rel)) {
    return Response.json({ error: "not found" }, { status: 404 });
  }
  try {
    const buf = await readFile(path.join(DATA_DIR, rel));
    const type = rel.endsWith(".png") ? "image/png" : "application/json";
    return new Response(new Uint8Array(buf), {
      headers: { "content-type": type, "cache-control": "private, max-age=300" },
    });
  } catch {
    return Response.json(
      { error: "missing", hint: "Run the data pipeline first: npm run pipeline" },
      { status: 404 },
    );
  }
}

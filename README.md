# ValC9Scout

VALORANT match prep for coaches. Pick your team and the opponent, then walk through eight steps:

1. **Game plan**: three things to know, a predicted Bo3 veto with recommended bans and picks, and a map pool matchup.
2. **Map war room**: heatmaps of kills, deaths, opening duels, plants, utility, defender setups and Operator kills. Filter by side, player and round time. Includes a round explorer that replays every kill, ability (with aim direction) and plant on the map.
3. **Utility lab**: every ability of every agent: casts per round compared with the league, attack and defense split, share used before the first kill and after the plant, timing in the round, win % when used, damage and kills, hot zones, cast positions with aim arrows, and an ultimate tracker (entry, post-plant, hold, retake).
4. **Operator report**: who buys it, how often by map, side and buy type, kills per round, opening kills, deaths holding it, win % with and without it, when and where it kills, and how to play against it.
5. **Economy**: buy types and win % by side, buy-vs-buy matrix, what they do after pistols, and a round-by-round economy flow.
6. **What's unusual**: every team metric against the league range and average, with our team alongside.
7. **Players to watch**: scout cards with agents, KPR, ADR, KAST, HS%, opening duels, clutches, Operator use and go-to utility.
8. **Coach AI** (coming next): preview of the assistant, plus a tactic board you can draw on.

## Running it

The GRID data is licensed for the hackathon only and is **never committed** here. `data/` is gitignored.

```bash
# 1. Data, next to this repo
git clone https://github.com/cloud9esports/stl-hackathon-2026-grid-starter ../stl-hackathon-2026-grid-starter

# 2. Build scouting data (about 6 minutes for all 857 series)
pip install -r pipeline/requirements.txt
npm install
npm run pipeline            # STL_EVENTS="VCT Americas,VALORANT Masters" for pro play only

# 3. App
npm run dev                 # http://localhost:3000
```

Set `STL_DATA_DIR` if the data repo lives elsewhere.

## How it works

- `pipeline/extract.py` streams each series feed and its ability supplement into a compact extract.
- `pipeline/geometry.py` draws every map from player positions (there are no map images in the data), rotates it so attackers spawn at the bottom and finds bomb sites by clustering plant positions. Site letters are inferred left to right; override them in `pipeline/common.py` (`SITE_ORDER`).
- `pipeline/aggregate.py` builds per-team profiles, league baselines and round replays in `data/generated/`.
- The Next.js app (`src/`) reads those files through `/api/data/...`.

Buy types use team loadout value at barrier drop: eco under 6,000, half buy under 18,500, full buy above.

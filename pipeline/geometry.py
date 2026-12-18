"""Build a minimap for every map from where players stand when things happen.

The GRID data has no map images or site names. We draw each map's walkable area from the
density of kill and ability-cast positions, rotate it so attackers spawn at the bottom,
and find bomb sites by clustering plant positions.

Output: data/generated/maps/{map}.json and {map}.png
"""
from __future__ import annotations

import collections
import io

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
from scipy.cluster.vq import kmeans2

from common import SITE_COUNT, SITE_ORDER, iter_extracts, write_json
from config import GEN_DIR

N = 320  # density grid
IMG = 900


def tf(x, y, rot):
    """GRID (x, y) -> screen (u right, v down), then rot quarter turns."""
    u, v = np.asarray(y, float), -np.asarray(x, float)
    for _ in range(rot):
        u, v = -v, u
    return u, v


def collect():
    pts = collections.defaultdict(list)
    spawn = collections.defaultdict(lambda: {"attacker": [], "defender": []})
    plants = collections.defaultdict(list)
    for d in iter_extracts():
        for g in d["games"].values():
            m = g["map"]
            side_of = {}
            for rn, r in g["rounds"].items():
                for tid, t in (r.get("teams") or {}).items():
                    side_of[(rn, tid)] = t["side"]
                for k in r["kills"]:
                    for p in (k["kp"], k["vp"]):
                        if p:
                            pts[m].append(p)
                if r.get("plant") and r["plant"].get("p"):
                    plants[m].append(r["plant"]["p"])
            windows = [(r["start"], r["ft"], rn) for rn, r in g["rounds"].items() if r.get("start") and r.get("ft")]
            for c in g["casts"]:
                if c[4]:
                    pts[m].append(c[4])
                if c[4] is None:
                    continue
                p = g["players"].get(c[1])
                if not p:
                    continue
                for s0, f, rn in windows:
                    if s0 <= c[0] < f:  # buy-phase cast: the player is still in spawn
                        sd = side_of.get((rn, p["team"]))
                        if sd in ("attacker", "defender"):
                            spawn[m][sd].append(c[4])
                        break
    return pts, spawn, plants


def build(m, P, spawn, plants):
    P = np.array(P, float)
    atk = np.array(spawn["attacker"] or [[0, 0]], float)
    dfd = np.array(spawn["defender"] or [[0, 0]], float)
    best = None
    for rot in range(4):
        _, av = tf(atk[:, 0], atk[:, 1], rot)
        _, dv = tf(dfd[:, 0], dfd[:, 1], rot)
        score = np.median(av) - np.median(dv)
        if best is None or score > best[0]:
            best = (score, rot)
    rot = best[1]
    U, V = tf(P[:, 0], P[:, 1], rot)
    lo = np.percentile(np.c_[U, V], 0.2, axis=0)
    hi = np.percentile(np.c_[U, V], 99.8, axis=0)
    span = float(max(hi - lo) * 1.08)
    c = (lo + hi) / 2
    lo = c - span / 2

    H, _, _ = np.histogram2d(V, U, bins=N, range=[[lo[1], lo[1] + span], [lo[0], lo[0] + span]])
    mask = ndimage.binary_closing(H >= 2, iterations=2)
    hl, hn = ndimage.label(~mask)
    hs = ndimage.sum(~mask, hl, range(1, hn + 1))
    mask |= np.isin(hl, 1 + np.where(hs < 60)[0])
    lab, n = ndimage.label(mask)
    sizes = ndimage.sum(mask, lab, range(1, n + 1))
    mask = np.isin(lab, 1 + np.where(sizes > 40)[0])

    big = np.array(Image.fromarray((mask * 255).astype("uint8")).resize((IMG, IMG), Image.BILINEAR).filter(ImageFilter.GaussianBlur(2.2)))
    fl = big > 128
    edge = fl & ~ndimage.binary_erosion(fl, iterations=3)
    dens = np.array(Image.fromarray((np.log1p(H) / max(np.log1p(H).max(), 1) * 255).astype("uint8")).resize((IMG, IMG), Image.BILINEAR)) / 255.0
    img = np.zeros((IMG, IMG, 4), "uint8")
    floor = np.array([226, 232, 240], float)
    deep = np.array([203, 213, 225], float)
    img[fl, :3] = (floor * (1 - dens[fl, None]) + deep * dens[fl, None]).astype("uint8")
    img[fl, 3] = 255
    img[edge, :3] = [100, 116, 139]
    img[edge, 3] = 255

    def norm(x, y):
        u, v = tf(x, y, rot)
        return (u - lo[0]) / span, (v - lo[1]) / span

    # bomb sites
    sites = []
    if plants:
        pl = np.array(plants, float)
        pu, pv = norm(pl[:, 0], pl[:, 1])
        X = np.c_[pu, pv]
        k = SITE_COUNT.get(m, 2)
        cent, labs = kmeans2(X, k, minit="++", seed=7)
        order = list(np.argsort(cent[:, 0]))
        letters = SITE_ORDER.get(m, "ABC"[:k])
        yy, xx = np.mgrid[0:IMG, 0:IMG]
        for i, o in enumerate(order):
            pts = X[labs == o]
            cu, cv = pts.mean(0)
            r = float(np.percentile(np.hypot(pts[:, 0] - cu, pts[:, 1] - cv), 90) + 0.02)
            sites.append({"name": letters[i], "u": round(float(cu), 4), "v": round(float(cv), 4), "r": round(r, 4)})
            sel = fl & ((xx - cu * IMG) ** 2 + (yy - cv * IMG) ** 2 < (r * IMG) ** 2)
            img[sel, :3] = (img[sel, :3] * 0.55 + np.array([253, 230, 138]) * 0.45).astype("uint8")
        sites.sort(key=lambda s: s["name"])

    su = [float(np.median(a)) for a in norm(atk[:, 0], atk[:, 1])]
    sd = [float(np.median(a)) for a in norm(dfd[:, 0], dfd[:, 1])]
    buf = io.BytesIO()
    Image.fromarray(img, "RGBA").save(buf, "PNG", optimize=True)
    (GEN_DIR / "maps").mkdir(parents=True, exist_ok=True)
    (GEN_DIR / "maps" / f"{m}.png").write_bytes(buf.getvalue())
    meta = {
        "map": m, "rot": rot, "lo": [float(lo[0]), float(lo[1])], "span": span, "sites": sites,
        "spawn": {"attacker": su, "defender": sd}, "samples": int(len(P)),
    }
    write_json(f"maps/{m}.json", meta)
    return meta


def main():
    pts, spawn, plants = collect()
    for m in sorted(pts):
        if len(pts[m]) < 3000:
            continue
        meta = build(m, pts[m], spawn[m], plants[m])
        print(m, "rot", meta["rot"], "sites", [s["name"] for s in meta["sites"]], "samples", meta["samples"])


if __name__ == "__main__":
    main()

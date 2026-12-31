"""
Build data/nuclides.js for the Isotope-of-the-Day homepage.

Downloads (once) from the IAEA Nuclear Data Section LiveChart API
(https://nds.iaea.org/relnsd/v1/data) and writes a single JS file that the
static page loads with a <script> tag, so the page works offline from file://.

Usage:
    python tools/build_data.py                 # cache in tools/cache
    python tools/build_data.py --cache DIR     # cache somewhere else
    python tools/build_data.py --min-hl 1      # min half-life (s) for the random pool

Re-running reuses cached downloads; delete the cache to refresh from IAEA.
"""
import argparse
import csv
import io
import json
import os
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

API = "https://nds.iaea.org/relnsd/v1/data?"
UA = "Mozilla/5.0 (isotope-homepage data builder)"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def fetch(query, cache_path, retries=4):
    if os.path.exists(cache_path) and os.path.getsize(cache_path) > 0:
        with open(cache_path, encoding="utf-8") as f:
            return f.read()
    last = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(API + query, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                text = r.read().decode("utf-8", "replace")
            with open(cache_path, "w", encoding="utf-8") as f:
                f.write(text if text.strip() else "EMPTY")
            return text
        except Exception as e:  # noqa: BLE001
            last = e
            time.sleep(1.5 * (attempt + 1))
    print(f"  ! failed {query}: {last}", file=sys.stderr)
    return ""


def rows(text):
    if not text or text.strip() in ("", "0", "EMPTY") or "," not in text.split("\n", 1)[0]:
        return []
    return list(csv.DictReader(io.StringIO(text)))


def num(s, default=None):
    try:
        return float(s)
    except (TypeError, ValueError):
        return default


def r3(x, nd=4):
    if x is None:
        return None
    return float(f"{x:.{nd}g}")


def is_ground(row):
    pe = row.get("p_energy", "")
    return pe in ("", "0") or num(pe, 1) == 0


# decay mode -> IAEA radiation type to request
def merge_lines(lines, tol):
    """Merge (energy, intensity) lines closer than tol keV (intensity-weighted energy, summed
    intensity); return them strongest first."""
    lines = sorted((e, i) for e, i in lines if e and i and i > 0)
    out = []
    for e, i in lines:
        if out and e - out[-1][0] <= tol:
            e0, i0 = out[-1]
            out[-1] = ((e0 * i0 + e * i) / (i0 + i), i0 + i)
        else:
            out.append((e, i))
    return sorted(out, key=lambda l: -l[1])


RAD_TYPE = {
    "A": "a",
    "B-": "bm", "2B-": "bm", "B-N": "bm", "B-2N": "bm", "B-A": "bm",
    "EC+B+": "bp", "EC": "bp", "B+": "bp", "2EC": "bp", "2B+": "bp", "ECP": "bp", "B+P": "bp",
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache", default=os.path.join(ROOT, "tools", "cache"))
    ap.add_argument("--min-hl", type=float, default=1.0,
                    help="minimum half-life in seconds for radioactive nuclides in the random pool")
    ap.add_argument("--workers", type=int, default=6)
    args = ap.parse_args()
    os.makedirs(args.cache, exist_ok=True)

    print("ground states ...")
    ground = rows(fetch("fields=ground_states&nuclides=all", os.path.join(args.cache, "ground.csv")))
    print("U-235 fission yields ...")
    fy_ind = rows(fetch("fields=independent_fy&parents=235u", os.path.join(args.cache, "fy_ind.csv")))
    fy_cum = rows(fetch("fields=cumulative_fy&parents=235u", os.path.join(args.cache, "fy_cum.csv")))

    # ---- basic table for every known ground state ------------------------------------
    nuclides = {}
    for g in ground:
        z, n = int(g["z"]), int(g["n"])
        if z == 0:
            continue
        stable = g["half_life"] == "STABLE"
        hl_s = num(g["half_life_sec"])
        hl_txt = ""
        if not stable and g["half_life"]:
            op = {"LT": "<", "GT": ">", "AP": "~", "LE": "\u2264", "GE": "\u2265"}.get(g["operator_hl"], "")
            hl_txt = f"{op}{g['half_life']} {g['unit_hl']}".strip()
        decays = []
        for k in ("1", "2", "3"):
            m = g[f"decay_{k}"]
            if m:
                decays.append([m, num(g[f"decay_{k}_%"])])
        nuclides[(z, n)] = {
            "z": z, "n": n, "s": g["symbol"],
            "m": r3(num(g["atomic_mass"]) / 1e6, 12) if num(g["atomic_mass"]) else None,
            "st": 1 if stable else 0,
            "hl": hl_s if not stable else None,
            "ht": hl_txt,
            "jp": g["jp"],
            "ab": num(g["abundance"]),
            "dk": decays,
            "be": r3(num(g["binding"]), 7),
            "me": r3(num(g["massexcess"]), 8),
            "mu": num(g["magnetic_dipole"]),
            "qa": r3(num(g["qa"]), 7), "qb": r3(num(g["qbm"]), 7), "qe": r3(num(g["qec"]), 7),
            "sn": r3(num(g["sn"]), 7), "sp": r3(num(g["sp"]), 7),
            "dis": g["discovery"],
        }

    # ---- U-235 fission yields (sum over isomeric levels) -------------------------------
    fy = {}
    for src, key, col in ((fy_ind, "i", "independent_thermal_fy"), (fy_cum, "c", "cumulative_thermal_fy")):
        for r in src:
            z, a = int(r["z_daughter"]), int(r["a_daughter"])
            v = num(r[col], 0) or 0
            d = fy.setdefault(f"{z}-{a}", {"i": 0.0, "c": 0.0})
            d[key] += v
    fy = {k: {"i": r3(v["i"], 4), "c": r3(v["c"], 4)} for k, v in fy.items() if v["i"] > 0 or v["c"] > 0}

    # ---- pool: stable + radioactive with half-life >= min-hl ---------------------------
    pool = [k for k, v in nuclides.items()
            if v["st"] or (v["hl"] is not None and v["hl"] >= args.min_hl and v["dk"])]
    radio = [k for k in pool if not nuclides[k]["st"]]
    print(f"pool: {len(pool)} nuclides ({len(radio)} radioactive)")

    jobs = []
    for (z, n) in radio:
        v = nuclides[(z, n)]
        name = f"{z + n}{v['s'].lower()}"
        types = {RAD_TYPE[m] for m, _ in v["dk"] if m in RAD_TYPE}
        types.add("g")
        for t in sorted(types):
            jobs.append(((z, n), t, f"fields=decay_rads&nuclides={name}&rad_types={t}",
                         os.path.join(args.cache, f"{name}_{t}.csv")))

    print(f"decay radiation requests: {len(jobs)} (cached ones are skipped)")
    done = [0]

    def run(job):
        key, t, q, path = job
        txt = fetch(q, path)
        done[0] += 1
        if done[0] % 200 == 0:
            print(f"  {done[0]}/{len(jobs)}")
        return key, t, rows(txt)

    with ThreadPoolExecutor(max_workers=args.workers) as ex:
        results = list(ex.map(run, jobs))

    rads = {}
    for key, t, rs in results:
        rads.setdefault(key, {})[t] = [r for r in rs if is_ground(r)]

    # ---- per-nuclide decay detail ------------------------------------------------------
    detail = {}
    for key in radio:
        v = nuclides[key]
        rr = rads.get(key, {})
        modes = []
        for m, br in v["dk"]:
            t = RAD_TYPE.get(m)
            entry = {"m": m, "br": br}
            sub = [r for r in rr.get(t, []) if r.get("decay") == m] if t else []
            if not sub and t:
                sub = rr.get(t, [])
            if sub:
                entry["q"] = r3(num(sub[0].get("q")), 7)
                entry["dj"] = None
            if t == "a" and sub:
                best = max(sub, key=lambda r: num(r.get("intensity"), 0) or 0)
                entry["r"] = {"t": "\u03b1", "e": r3(num(best["energy"]), 6),
                              "i": r3(num(best["intensity"]), 4),
                              "lv": r3(num(best.get("daughter_level_energy")), 6)}
            elif t == "bm" and sub:
                best = max(sub, key=lambda r: num(r.get("intensity_beta"), 0) or 0)
                entry["r"] = {"t": "\u03b2\u207b", "e": r3(num(best.get("max_energy")), 6),
                              "em": r3(num(best.get("mean_energy")), 6),
                              "i": r3(num(best.get("intensity_beta")), 4),
                              "lv": r3(num(best.get("daughter_level_energy")), 6)}
            elif t == "bp" and sub:
                bplus = [r for r in sub if (num(r.get("intensity_beta"), 0) or 0) > 0]
                ecs = [r for r in sub if (num(r.get("intensity_ec"), 0) or 0) > 0]
                if bplus:
                    b = max(bplus, key=lambda r: num(r["intensity_beta"], 0))
                    emax = num(b.get("max_energy"))
                    if emax is None and num(b.get("q")) is not None:
                        # endpoint = Q_EC - 2 m_e c^2 - level energy fed
                        emax = num(b.get("q")) - 1021.998 - (num(b.get("daughter_level_energy"), 0) or 0)
                    entry["r"] = {"t": "\u03b2\u207a", "e": r3(emax, 6),
                                  "em": r3(num(b.get("mean_energy")), 6),
                                  "i": r3(num(b.get("intensity_beta")), 4),
                                  "lv": r3(num(b.get("daughter_level_energy")), 6)}
                if ecs:
                    e = max(ecs, key=lambda r: num(r["intensity_ec"], 0))
                    entry["ec"] = {"t": "EC", "e": r3(num(e.get("energy_ec")), 6),
                                   "i": r3(num(e.get("intensity_ec")), 4),
                                   "lv": r3(num(e.get("daughter_level_energy")), 6)}
            if "q" not in entry or entry.get("q") is None:
                q = {"A": v["qa"], "B-": v["qb"], "EC": v["qe"], "EC+B+": v["qe"], "B+": v["qe"]}.get(m)
                entry["q"] = q
            entry.pop("dj", None)
            modes.append(entry)
        g = [r for r in rr.get("g", []) if r.get("start_level_energy")]
        gam = None
        if g:
            best = max(g, key=lambda r: num(r.get("intensity"), 0) or 0)
            if (num(best.get("intensity"), 0) or 0) >= 1e-3:
                gam = [r3(num(best["energy"]), 7), r3(num(best["intensity"]), 4)]
        d = {"md": modes, "g": gam}
        # Lines for the simulated gamma spectrum. In the gamma file, rows with a start level are
        # gamma transitions; the rest are annihilation radiation (511 keV) and X-rays.
        gl = merge_lines([(num(r.get("energy")), num(r.get("intensity"))) for r in g], 0.05)
        gl = [l for l in gl if l[1] >= 0.01][:12]
        if gl:
            d["gl"] = [[r3(e, 6), r3(i, 3)] for e, i in sorted(gl)]
        other = [r for r in rr.get("g", []) if not r.get("start_level_energy")]
        ann = sum(num(r.get("intensity"), 0) or 0 for r in other
                  if abs((num(r.get("energy"), 0) or 0) - 511) < 0.5)
        if ann >= 0.01:
            d["an"] = r3(ann, 4)
        xl = merge_lines([(num(r.get("energy")), num(r.get("intensity"))) for r in other
                          if 10 <= (num(r.get("energy"), 0) or 0) < 505], 1.0)
        xl = [l for l in xl if l[1] >= 0.1][:4]
        if xl:
            d["xl"] = [[r3(e, 5), r3(i, 3)] for e, i in sorted(xl)]
        detail[f"{key[0]}-{key[1]}"] = d

    # ---- write ---------------------------------------------------------------------------
    cols = ["z", "n", "s", "m", "st", "hl", "ht", "jp", "ab", "dk", "be", "me", "mu", "qa", "qb", "qe", "sn", "sp", "dis"]
    table = [[nuclides[k][c] for c in cols] for k in sorted(nuclides)]
    out = {
        "source": "IAEA Nuclear Data Section, LiveChart of Nuclides API (ENSDF / AME / JEFF fission yields)",
        "built": time.strftime("%Y-%m-%d"),
        "cols": cols,
        "nuclides": table,
        "pool": [f"{z}-{n}" for z, n in sorted(pool)],
        "detail": detail,
        "fy": fy,
    }
    os.makedirs(os.path.join(ROOT, "data"), exist_ok=True)
    path = os.path.join(ROOT, "data", "nuclides.js")
    with open(path, "w", encoding="utf-8") as f:
        f.write("/* Generated by tools/build_data.py. Data: " + out["source"] + " */\n")
        f.write("window.NUCLIDE_DATA = ")
        json.dump(out, f, separators=(",", ":"), ensure_ascii=False)
        f.write(";\n")
    print(f"wrote {path} ({os.path.getsize(path) / 1024:.0f} KB)")


if __name__ == "__main__":
    main()

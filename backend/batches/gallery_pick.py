"""Find gallery photo candidates (Commons files used in each entry's Wikipedia article).

Usage: python batches/gallery_pick.py <cache_dir> <out.json>
Writes [{slug, file, caption, thumb}] for entries that have no gallery images yet; only files that exist on
Wikimedia Commons (so carry an open licence) are kept. Pick and check the results before using them.
"""
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from wiki_fill import DATA  # noqa: E402
from wiki_lead import MANIFEST, strip_markup  # noqa: E402

UA = {"User-Agent": "WARFRONT-edu-data-tool/1.0 (educational project)"}
SKIP = re.compile(r"map|diagram|logo|emblem|insignia|flag|seal|chart|graph|drawing|schematic|plan|profile|line art|"
                  r"silhouette|badge|patch|roundel|coat of arms|signature|portrait|crest|icon|\.svg$", re.I)


def files_in(t):
    out = []
    for m in re.finditer(r"\[\[(?:File|Image):([^|\]]+)\|?((?:[^\[\]]|\[\[[^\]]*\]\])*)\]\]", t):
        cap = m.group(2).split("|")[-1]
        out.append((m.group(1).strip(), strip_markup(cap).strip()))
    for g in re.finditer(r"<gallery[^>]*>([\s\S]*?)</gallery>", t):
        for ln in g.group(1).split("\n"):
            if "|" in ln or ln.strip():
                name, _, cap = ln.partition("|")
                name = re.sub(r"^(File|Image):", "", name.strip())
                if name:
                    out.append((name, strip_markup(cap).strip()))
    return out


def commons_info(names):
    res = {}
    for i in range(0, len(names), 40):
        chunk = names[i:i + 40]
        q = urllib.parse.urlencode({"action": "query", "format": "json", "prop": "imageinfo", "iiprop": "url|size",
                                    "iiurlwidth": 320, "titles": "|".join("File:" + n for n in chunk)})
        req = urllib.request.Request("https://commons.wikimedia.org/w/api.php?" + q, headers=UA)
        for attempt in range(4):
            try:
                with urllib.request.urlopen(req, timeout=40) as r:
                    data = json.load(r)
                break
            except Exception:  # noqa: BLE001
                time.sleep(6 * (attempt + 1))
        else:
            continue
        norm = {n["to"]: n["from"] for n in data.get("query", {}).get("normalized", [])}
        for p in data.get("query", {}).get("pages", {}).values():
            if "imageinfo" in p and int(p.get("pageid", -1)) > 0:
                ii = p["imageinfo"][0]
                orig = norm.get(p["title"], p["title"])[5:]
                res[orig] = {"thumb": ii.get("thumburl"), "w": ii.get("width"), "h": ii.get("height")}
        time.sleep(1.5)
    return res


def main(cache: Path, out: Path):
    picks = []
    for f in sorted(DATA.glob("*/*.json")):
        e = json.loads(f.read_text(encoding="utf-8"))
        if e.get("images"):
            continue
        cf = cache / f"{e['slug']}.json"
        if not cf.exists():
            continue
        t = json.loads(cf.read_text(encoding="utf-8")).get("parse", {}).get("wikitext", "")
        primary = (MANIFEST.get(e.get("image", ""), {}).get("page", "").split("File:")[-1]).replace("_", " ")
        primary = urllib.parse.unquote(primary).lower()
        cands = []
        for name, cap in files_in(t):
            n = name.replace("_", " ")
            if n.lower() == primary or SKIP.search(n) or not re.search(r"\.(jpe?g)$", n, re.I):
                continue
            if n not in [c[0] for c in cands]:
                cands.append((n, cap))
        picks.append({"slug": e["slug"], "domain": e["domain"], "name": e["name"], "cands": cands[:4]})
    names = sorted({c[0] for p in picks for c in p["cands"]})
    info = commons_info(names)
    rows = []
    for p in picks:
        for n, cap in p["cands"]:
            if n in info and info[n]["thumb"] and (info[n]["w"] or 0) >= 800:
                rows.append({"slug": p["slug"], "name": p["name"], "file": n, "caption": cap, "thumb": info[n]["thumb"]})
    out.write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
    print(len(picks), "entries,", len(rows), "candidates on Commons")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))

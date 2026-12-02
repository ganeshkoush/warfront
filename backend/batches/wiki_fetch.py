"""Download Wikipedia wikitext for every entry that is not yet verified.

Usage: python batches/wiki_fetch.py <cache_dir>
Saves <cache_dir>/<slug>.json (the API parse response). Skips files already cached.
"""
import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data" / "equipment"
UA = {"User-Agent": "WARFRONT-edu-data-tool/1.0 (educational project)"}


def title_of(entry):
    for s in entry.get("sources", []):
        url = s.get("url", "")
        if "wikipedia.org/wiki/" in url:
            return urllib.parse.unquote(url.split("/wiki/", 1)[1].split("#")[0])
    return None


def main(cache: Path):
    cache.mkdir(parents=True, exist_ok=True)
    for f in sorted(DATA.glob("*/*.json")):
        e = json.loads(f.read_text(encoding="utf-8"))
        if e.get("lastVerified"):
            continue
        out = cache / f"{e['slug']}.json"
        if out.exists():
            continue
        title = title_of(e)
        q = urllib.parse.urlencode({"action": "parse", "page": title, "prop": "wikitext", "redirects": 1,
                                    "format": "json", "formatversion": 2})
        for attempt in range(4):
            try:
                req = urllib.request.Request(f"https://en.wikipedia.org/w/api.php?{q}", headers=UA)
                with urllib.request.urlopen(req, timeout=30) as r:
                    out.write_bytes(r.read())
                print("ok", e["slug"], title)
                break
            except Exception as ex:  # noqa: BLE001
                print("retry", e["slug"], ex)
                time.sleep(5 * (attempt + 1))
        time.sleep(1.2)


if __name__ == "__main__":
    main(Path(sys.argv[1]))

"""Add a description (Wikipedia lead, first paragraphs) and primary-image alt text to entries missing them.

Usage: python batches/wiki_lead.py <cache_dir> [--dry]

* description: up to the first two lead paragraphs, each cut to at most three sentences (the Wikipedia source is cited).
* imageAlt: the Wikipedia infobox alt text when the infobox shows the same Commons file, otherwise
  "<entry name> — <Commons file title>".
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from wiki_fill import DATA, expand, find_template, params  # noqa: E402

MANIFEST = json.loads((DATA.parents[2] / "src" / "data" / "images.generated.json").read_text(encoding="utf-8"))


def strip_markup(v):
    v = re.sub(r"<ref[^>]*/>|<ref[^>]*>[\s\S]*?</ref>|<!--[\s\S]*?-->", "", v)
    for _ in range(8):
        new = re.sub(r"\{\{([^{}]*)\}\}", lambda m: expand(m.group(1)), v)
        if new == v:
            break
        v = new
    v = re.sub(r"\{\|[\s\S]*?\|\}", "", v)
    for _ in range(3):
        v = re.sub(r"\[\[(?:File|Image):[^\[\]]*(?:\[\[[^\]]*\]\][^\[\]]*)*\]\]", "", v)
    v = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", v)
    v = re.sub(r"\[https?://\S+ ([^\]]*)\]", r"\1", v)
    v = re.sub(r"</?[a-z][^>]*>", "", v).replace("&nbsp;", " ").replace("'''", "").replace("''", "")
    v = re.sub(r"\(\s*[;,]?\s*\)", "", v)
    return v


def sentences(p, n=3):
    parts = re.split(r"(?<=[a-z0-9\)%\]][.!?])\s+(?=[A-Z\"(])", p)
    return " ".join(parts[:n]).strip()


def lead(t):
    body = re.split(r"\n==[^=]", t, maxsplit=1)[0]
    text = strip_markup(body)
    paras = []
    for para in re.split(r"\n\s*\n", text):
        para = re.sub(r"\s+", " ", para).strip()
        if len(para) < 80 or para.startswith(("|", "{", "}", "!", "*", "#", ":")):
            continue
        para = re.sub(r"\s+([,.;])", r"\1", para)
        paras.append(sentences(para))
        if len(paras) == 2:
            break
    return paras


def file_key(name):
    return re.sub(r"^(File|Image):", "", (name or "").strip(), flags=re.I).replace("_", " ").strip().lower()


def alt_for(e, t):
    m = MANIFEST.get(e.get("image", ""))
    if not m:
        return None
    ours = file_key(m.get("page", "").split("/wiki/")[-1].replace("%20", " "))
    for names in (["Infobox aircraft", "Infobox aircraft type", "Infobox aircraft begin"], ["Infobox weapon"],
                  ["Infobox ship/image", "Infobox ship image"], ["Infobox spaceflight"], ["Infobox"]):
        b = find_template(t, names)
        if b:
            p = params(b)
            img = file_key(p.get("image") or p.get("ship image") or "")
            alt = strip_markup(p.get("alt") or p.get("image alt") or p.get("ship image alt") or "").strip()
            if img and img == ours and len(alt) > 10:
                return alt
    title = (m.get("title") or "").strip()
    title = re.sub(r"\.(jpe?g|png|tiff?|gif|webp)$", "", title, flags=re.I)
    return f"{e['name']} — {title}" if title else f"Photograph of the {e['name']}"


def main(cache: Path, dry: bool):
    nd = na = 0
    for f in sorted(DATA.glob("*/*.json")):
        e = json.loads(f.read_text(encoding="utf-8"))
        cf = cache / f"{e['slug']}.json"
        if not cf.exists():
            continue
        t = json.loads(cf.read_text(encoding="utf-8")).get("parse", {}).get("wikitext", "")
        if not t:
            continue
        changed = []
        if not e.get("description"):
            d = lead(t)
            if d:
                e["description"] = d; nd += 1; changed.append("description")
        if not e.get("imageAlt"):
            a = alt_for(e, t)
            if a:
                e["imageAlt"] = a[:250]; na += 1; changed.append("alt")
        if changed:
            print(f"{e['slug']:34} {', '.join(changed)}")
            if not dry:
                f.write_text(json.dumps(e, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"descriptions {nd}, alt texts {na}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), "--dry" in sys.argv)

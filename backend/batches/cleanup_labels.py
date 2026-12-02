"""One-off clean-up: standard spec labels and origin ISO3 codes.

Usage: python batches/cleanup_labels.py
"""
import json
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data" / "equipment"

RENAME = {  # (domain, old label) -> new label
    ("land", "Road speed"): "Speed (road)", ("land", "Speed"): "Speed (road)", ("land", "Main gun"): "Main armament",
    ("air", "Main rotor diameter"): "Rotor diameter", ("naval", "Boats"): "Ships", ("naval", "Air wing"): "Aircraft carried",
}
ORIGIN = {
    "mil-mi-8": ["RUS"], "bmp-1": ["RUS"], "t-72": ["RUS"], "admiral-kuznetsov": ["RUS"], "glonass": ["RUS"],
    "sputnik-1": ["RUS"], "airbus-a400m-atlas": ["FRA", "DEU", "ESP", "GBR"],
    "eurofighter-typhoon": ["GBR", "DEU", "ITA", "ESP"],
}

for f in sorted(DATA.glob("*/*.json")):
    e = json.loads(f.read_text(encoding="utf-8"))
    changed = False
    specs = []
    for s in e.get("specs", []):
        lab = s["label"]
        new = RENAME.get((e["domain"], lab))
        if not new and "(" in lab and lab.split(" (")[0] in ("Length", "Wingspan") and e["domain"] == "air":
            new = lab.split(" (")[0]
            s["value"] = f"{lab.split(' (')[1].rstrip(')')}: {s['value']}"
        if new:
            s["label"] = new
            changed = True
        specs.append(s)
    # one row per label: keep the source-cited row, else the first
    out, seen = [], {}
    for s in specs:
        if s["label"] in seen:
            i = seen[s["label"]]
            if s.get("refs") and not out[i].get("refs"):
                out[i] = s
            changed = True
            continue
        seen[s["label"]] = len(out)
        out.append(s)
    e["specs"] = out
    if e["slug"] in ORIGIN and not e.get("origin"):
        e["origin"] = ORIGIN[e["slug"]]
        changed = True
    if changed:
        f.write_text(json.dumps(e, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print("updated", e["slug"])

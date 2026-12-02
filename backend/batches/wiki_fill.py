"""Fill unverified library entries with spec figures from their Wikipedia infoboxes.

Usage: python batches/wiki_fill.py <cache_dir> [--dry]

* Reads the wikitext downloaded by wiki_fetch.py.
* Adds only spec labels the entry does not already have (existing figures are kept).
* Every added spec points (refs) at the entry's Wikipedia source, which gets a read date.
* Single-source figures: entries are NOT stamped lastVerified.
* Safety boundary: armour/protection fields and missile ranges are never copied.
"""
import json
import re
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data" / "equipment"
READ = "2 Dec 2026"

# ---------------------------------------------------------------- numbers & units
FACTORS = {  # unit -> (target unit, factor); imperial units are flipped so metric comes first
    "m": ("ft", 3.28084), "km": ("mi", 0.621371), "km/h": ("mph", 0.621371), "kmh": ("mph", 0.621371),
    "kn": ("km/h", 1.852), "knot": ("km/h", 1.852), "knots": ("km/h", 1.852), "nmi": ("km", 1.852),
    "t": ("short tons", 1.10231), "tonne": ("short tons", 1.10231), "tonnes": ("short tons", 1.10231),
    "kg": ("lb", 2.20462), "mm": ("in", 0.0393701), "cm": ("in", 0.393701),
    "kW": ("hp", 1.34102), "kN": ("lbf", 224.809), "m/s": ("ft/min", 196.85), "m2": ("sq ft", 10.7639),
    "L": ("US gal", 0.264172), "l": ("US gal", 0.264172),
}
FLIP = {  # imperial unit -> (metric unit, factor)
    "ft": ("m", 0.3048), "mi": ("km", 1.60934), "mph": ("km/h", 1.60934), "lb": ("kg", 0.453592),
    "in": ("mm", 25.4), "LT": ("t", 1.01605), "long ton": ("t", 1.01605), "long tons": ("t", 1.01605),
    "ST": ("t", 0.907185), "short ton": ("t", 0.907185), "lbf": ("kN", 0.00444822), "hp": ("kW", 0.7457),
    "shp": ("kW", 0.7457), "PS": ("kW", 0.7355), "bhp": ("kW", 0.7457), "ft/min": ("m/s", 0.00508),
    "sqft": ("m2", 0.092903), "gal": ("L", 3.78541), "USgal": ("L", 3.78541), "impgal": ("L", 4.54609),
}
SHOW = {"kmh": "km/h", "m2": "m²", "sqft": "sq ft", "knot": "kn", "knots": "kn", "LT": "long tons",
        "ST": "short tons", "impgal": "imp gal", "USgal": "US gal", "l": "L"}


def num(text):
    try:
        return float(str(text).replace(",", "").strip())
    except ValueError:
        return None


def fmt(x):
    if x is None:
        return ""
    a = abs(x)
    v = round(x) if a >= 100 else round(x, 1) if a >= 10 else round(x, 2)
    s = f"{v:,.2f}".rstrip("0").rstrip(".") if not isinstance(v, int) else f"{v:,}"
    return s


def show(unit):
    return SHOW.get(unit, unit)


def measure(value, unit, value2=None, joiner="–"):
    """'9.97', 'm' -> '9.97 m (32.7 ft)'; imperial input is flipped to metric first."""
    a, b = num(value), num(value2) if value2 is not None else None
    if a is None:
        return f"{value} {show(unit)}".strip()
    if unit in FLIP:
        mu, f = FLIP[unit]
        main = fmt(a * f) + (joiner + fmt(b * f) if b is not None else "")
        orig = fmt(a) + (joiner + fmt(b) if b is not None else "")
        return f"{main} {show(mu)} ({orig} {show(unit)})"
    main = fmt(a) + (joiner + fmt(b) if b is not None else "")
    if unit in FACTORS:
        tu, f = FACTORS[unit]
        conv = fmt(a * f) + (joiner + fmt(b * f) if b is not None else "")
        return f"{main} {show(unit)} ({conv} {tu})"
    return f"{main} {show(unit)}".strip()


# ---------------------------------------------------------------- wikitext parsing
def split_top(s, sep="|"):
    parts, depth, cur, i = [], 0, [], 0
    while i < len(s):
        two = s[i:i + 2]
        if two in ("{{", "[["):
            depth += 1; cur.append(two); i += 2; continue
        if two in ("}}", "]]"):
            depth -= 1; cur.append(two); i += 2; continue
        if s[i] == sep and depth == 0:
            parts.append("".join(cur)); cur = []; i += 1; continue
        cur.append(s[i]); i += 1
    parts.append("".join(cur))
    return parts


def find_template(text, names):
    low = text.lower()
    for n in names:
        i = low.find("{{" + n.lower())
        while i >= 0:
            j, depth = i, 0
            while j < len(text):
                if text.startswith("{{", j):
                    depth += 1; j += 2
                elif text.startswith("}}", j):
                    depth -= 1; j += 2
                    if depth == 0:
                        break
                else:
                    j += 1
            body = text[i + 2:j - 2]
            nm = split_top(body)[0].strip().lower()
            if nm == n.lower():
                return body
            i = low.find("{{" + n.lower(), j)
    return None


def params(body):
    out = {}
    if not body:
        return out
    for p in split_top(body)[1:]:
        if "=" in p:
            k, v = p.split("=", 1)
            k = re.sub(r"[\s_]+", " ", k.strip().lower())
            for pre in ("ship ", "total ships "):
                if k.startswith(pre):
                    k = k[len(pre):]
            out.setdefault(k, v.strip())
    return out


LIST_T = {"plainlist", "plain list", "ubl", "unbulleted list", "flatlist", "hlist", "bulleted list", "tree list",
          "nowrap", "nobr", "small", "nowrap begin", "lang", "abbr", "unbulleted_list"}


def expand(t):
    parts = split_top(t)
    name = parts[0].strip().lower()
    args = [a.strip() for a in parts[1:]]
    pos = [a for a in args if not re.match(r"^[\w\s-]+=", a)]
    if name in ("convert", "cvt"):
        if len(pos) >= 4 and pos[1] in ("to", "-", "–", "and", "x", "×", "by"):
            return measure(pos[0], pos[3], pos[2], " × " if pos[1] in ("x", "×", "by") else "–")
        if len(pos) >= 2:
            unit = pos[1]
            if unit in ("ft", "foot") and len(pos) >= 4 and pos[3] == "in" and num(pos[2]) is not None:
                feet = (num(pos[0]) or 0) + num(pos[2]) / 12
                return f"{fmt(feet * 0.3048)} m ({pos[0]} ft {pos[2]} in)"
            return measure(pos[0], unit)
        return ""
    if name == "lang":
        return pos[-1] if pos else ""
    if name == "abbr":
        return pos[0] if pos else ""
    if name in LIST_T:
        return "; ".join(p for p in pos if p)
    if name in ("start date", "start date and age", "end date", "start-date"):
        return " ".join(pos[:1]) if pos else ""
    if name in ("aircraft specs",):
        return ""
    return ""  # refs, citations, flags, footnotes, unknown templates


def clean(v):
    if not v:
        return ""
    v = re.sub(r"<!--[\s\S]*?-->", "", v)
    v = re.sub(r"<ref[^>]*/>", "", v)
    v = re.sub(r"<ref[^>]*>[\s\S]*?</ref>", "", v)
    for _ in range(8):  # innermost templates first
        new = re.sub(r"\{\{([^{}]*)\}\}", lambda m: expand(m.group(1)), v)
        if new == v:
            break
        v = new
    v = re.sub(r"\[\[(?:File|Image):[^\]]*\]\]", "", v)
    v = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", v)
    v = re.sub(r"\[https?://\S+ ([^\]]*)\]", r"\1", v)
    v = re.sub(r"<br\s*/?>", "; ", v)
    v = re.sub(r"</?[a-z][^>]*>", "", v)
    v = v.replace("&nbsp;", " ").replace("&ndash;", "–").replace("'''", "").replace("''", "")
    v = re.sub(r"\n\s*[*#:]+\s*", "; ", v)
    v = re.sub(r"\s+", " ", v)
    v = re.sub(r"(;\s*)+", "; ", v).strip(" ;,")
    items = [i.strip(" *#:") for i in v.split("; ") if i.strip(" *#:")]
    # safety boundary: never copy reactor-fuel enrichment details
    items = [re.sub(r",?\s*\(?\b(LEU|HEU|enrich\w*|U-?235|weapons-grade)\b[^,;)]*\)?", "", x, flags=re.I).strip(" ,") for x in items]
    if len(items) > 4:
        items = items[:4] + ["…"]
    v = "; ".join(items)
    if len(v) > 200:
        v = v[:197].rsplit(" ", 1)[0] + "…"
    return v


def year(v):
    m = re.search(r"\b(1[89]\d\d|20\d\d)\b", v or "")
    return m.group(1) if m else ""


# ---------------------------------------------------------------- domain mappings
def land(t):
    p = params(find_template(t, ["Infobox weapon", "Infobox military vehicle"]))
    out = {}
    simple = {"crew": "Crew", "passengers": "Passengers", "mass": "Weight", "weight": "Weight", "length": "Length",
              "width": "Width", "height": "Height", "primary_armament": "Main armament",
              "secondary_armament": "Secondary armament", "pw_ratio": "Power-to-weight",
              "speed": "Speed (road)", "vehicle_range": "Range (road)", "number": "Number built",
              "caliber": "Calibre", "calibre": "Calibre", "payload_capacity": "Payload"}
    for k, lab in simple.items():
        v = clean(p.get(k))
        if v and lab not in out:
            out[lab] = v
    eng = clean(p.get("engine"))
    pw = clean(p.get("engine_power"))
    if eng or pw:
        out["Engine"] = ", ".join(x for x in (eng, pw) if x)
    y = year(clean(p.get("service")))
    if y:
        out["Entered service"] = y
    return out


def air(t):
    info = params(find_template(t, ["Infobox aircraft", "Infobox aircraft type", "Infobox aircraft begin"]))
    p = params(find_template(t, ["Aircraft specs"]))
    out = {}

    def m(key, unit, alt_key=None, alt_unit=None):
        v = clean(p.get(key))
        if num(v) is not None:
            return measure(v, unit)
        if alt_key:
            v2 = clean(p.get(alt_key))
            if num(v2) is not None:
                return measure(v2, alt_unit)
        return v if v and not re.fullmatch(r"[\d.,]+", v) else ""

    if clean(p.get("crew")):
        out["Crew"] = clean(p.get("crew"))
    for lab, k, u, ak, au in [("Length", "length m", "m", "length ft", "ft"), ("Wingspan", "span m", "m", "span ft", "ft"),
                              ("Height", "height m", "m", "height ft", "ft"),
                              ("Wing area", "wing area sqm", "m2", "wing area sqft", "sqft"),
                              ("Empty weight", "empty weight kg", "kg", "empty weight lb", "lb"),
                              ("Max take-off weight", "max takeoff weight kg", "kg", "max takeoff weight lb", "lb"),
                              ("Cruise speed", "cruise speed kmh", "km/h", "cruise speed mph", "mph"),
                              ("Combat radius", "combat range km", "km", "combat range nmi", "nmi"),
                              ("Ferry range", "ferry range km", "km", "ferry range nmi", "nmi"),
                              ("Service ceiling", "ceiling m", "m", "ceiling ft", "ft"),
                              ("Climb rate", "climb rate ms", "m/s", "climb rate ftmin", "ft/min"),
                              ("Rotor diameter", "main rot dia m", "m", "main rot dia ft", "ft")]:
        v = m(k, u, ak, au)
        if v:
            out[lab] = v
    sp = m("max speed kmh", "km/h", "max speed mph", "mph")
    mach = clean(p.get("max speed mach"))
    if sp or mach:
        out["Max speed"] = "; ".join(x for x in (sp, f"Mach {mach}" if mach and num(mach) else mach) if x)
    for lab, k in [("Fuel capacity", "fuel capacity"), ("Endurance", "endurance"), ("g limits", "g limits")]:
        v = clean(p.get(k))
        if v:
            out[lab] = v
    if clean(p.get("eng1 name")):
        n = clean(p.get("eng1 number")) or "1"
        name = clean(p.get("eng1 name"))
        typ = clean(p.get("eng1 type"))
        power = ""
        for k, u in [("eng1 kn", "kN"), ("eng1 kw", "kW"), ("eng1 shp", "shp"), ("eng1 hp", "hp"), ("eng1 lbf", "lbf")]:
            v = clean(p.get(k))
            if num(v) is not None:
                power = measure(v, u) + " each"
                ab = clean(p.get(k + "-ab"))
                if num(ab) is not None:
                    power += f"; {measure(ab, u)} with afterburner"
                break
        out["Engines"] = f"{n} × {name}" + (f" {typ}" if typ else "") + (f", {power}" if power else "")
    y = year(clean(info.get("introduction") or info.get("introduced")))
    if y:
        out["Entered service"] = y
    r = year(clean(info.get("retired")))
    if r:
        out["Retired"] = r
    return out


def naval(t):
    p = params(find_template(t, ["Infobox ship characteristics", "Infobox ship/characteristics"]))
    ov = params(find_template(t, ["Infobox ship class overview", "Infobox ship/class overview"]))
    car = params(find_template(t, ["Infobox ship career", "Infobox ship/career"]))
    p = {**ov, **car, **p}
    out = {}
    for k, lab in [("displacement", "Displacement"), ("length", "Length"), ("beam", "Beam"), ("draught", "Draught"),
                   ("draft", "Draught"), ("propulsion", "Propulsion"), ("speed", "Speed"), ("range", "Range"),
                   ("endurance", "Endurance"), ("complement", "Complement"), ("sensors", "Sensors"),
                   ("aircraft", "Aircraft carried"), ("test depth", "Test depth")]:
        v = clean(p.get(k))
        if v and lab not in out:
            out[lab] = v
    ships = [f"{clean(p.get(k))} {w}" for k, w in [("planned", "planned"), ("completed", "completed"),
                                                   ("active", "active"), ("building", "building"),
                                                   ("retired", "retired")] if num(clean(p.get(k))) is not None]
    if ships:
        out["Ships"] = ", ".join(ships)
    y = year(clean(p.get("in service") or p.get("in commission") or p.get("commissioned")))
    if y:
        out["Entered service"] = y
    return out


def systems(t):
    p = params(find_template(t, ["Infobox weapon"]))
    out = {}
    y = year(clean(p.get("service")))
    if y:
        out["Introduced"] = y
    d = clean(p.get("designer"))
    if d:
        out["Developer"] = d
    return out


MAPS = {"land": land, "air": air, "naval": naval, "systems": systems}
ALIASES = [{"Engine", "Engines"}, {"Main gun", "Main armament", "Armament"}, {"Speed", "Speed (road)", "Top speed"},
           {"Range", "Range (road)"}, {"Entered service", "Introduced", "In service", "Service entry"},
           {"Weight", "Mass", "Combat weight"}, {"Max speed", "Top speed"}, {"Ships", "Number built"}]


def has_label(existing, lab):
    low = {e.lower() for e in existing}
    if lab.lower() in low:
        return True
    for g in ALIASES:
        if lab in g and any(x.lower() in low for x in g):
            return True
    return False


def main(cache: Path, dry: bool):
    total = 0
    for f in sorted(DATA.glob("*/*.json")):
        e = json.loads(f.read_text(encoding="utf-8"))
        if e.get("lastVerified"):
            continue
        cf = cache / f"{e['slug']}.json"
        if not cf.exists():
            print("no-cache", e["slug"]); continue
        doc = json.loads(cf.read_text(encoding="utf-8"))
        if "parse" not in doc:
            print("no-page", e["slug"], doc.get("error", {}).get("info")); continue
        found = MAPS[e["domain"]](doc["parse"]["wikitext"])
        # find (or add) the Wikipedia source and stamp its read date
        srcs = e.setdefault("sources", [])
        wi = next((i for i, s in enumerate(srcs) if "wikipedia.org" in s.get("url", "")), None)
        srcs[wi].setdefault("read", READ)
        srcs[wi].setdefault("kind", "wikipedia")
        specs = e.setdefault("specs", [])
        added = []
        for lab, val in found.items():
            if not val or has_label([s["label"] for s in specs], lab):
                continue
            specs.append({"label": lab, "value": val, "refs": [wi]})
            added.append(lab)
        total += len(added)
        print(f"{e['domain']:8} {e['slug']:32} +{len(added):2}  {', '.join(added)}")
        if not dry:
            f.write_text(json.dumps(e, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("specs added:", total)


if __name__ == "__main__":
    main(Path(sys.argv[1]), "--dry" in sys.argv)

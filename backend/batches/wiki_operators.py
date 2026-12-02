"""Add operator countries from Wikipedia's "Operators" sections (or the linked "List of … operators" article).

Usage: python batches/wiki_operators.py <cache_dir> [--dry]

* Current operators -> role "operator" ("primary" when the country is also the origin); former -> "former".
* Sections about captured, non-state, potential, future, cancelled or evaluation users are skipped.
* Only countries in countries.json are kept (former states such as the Soviet Union are dropped).
* Existing operator rows are kept; new rows are added and the entry gets an operatorsNote naming the source.
"""
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from wiki_fill import DATA, clean  # noqa: E402

UA = {"User-Agent": "WARFRONT-edu-data-tool/1.0 (educational project)"}
COUNTRIES = json.loads((DATA.parent / "countries.json").read_text(encoding="utf-8"))
NAME = {c["name"].lower(): c["iso3"] for c in COUNTRIES}
ISO = {c["iso3"] for c in COUNTRIES}
NAME.update({k.lower(): v for k, v in {
    "United States": "USA", "United States of America": "USA", "US": "USA", "U.S.": "USA", "America": "USA",
    "United Kingdom": "GBR", "UK": "GBR", "Great Britain": "GBR", "Britain": "GBR", "Russia": "RUS",
    "Russian Federation": "RUS", "South Korea": "KOR", "Republic of Korea": "KOR", "Korea": "KOR",
    "North Korea": "PRK", "Taiwan": "TWN", "Republic of China": "TWN", "China": "CHN",
    "People's Republic of China": "CHN", "PRC": "CHN", "Turkey": "TUR", "Türkiye": "TUR", "Czech Republic": "CZE",
    "Czechia": "CZE", "Ivory Coast": "CIV", "Côte d'Ivoire": "CIV", "Democratic Republic of the Congo": "COD",
    "DR Congo": "COD", "Republic of the Congo": "COG", "Congo": "COG", "Myanmar": "MMR", "Burma": "MMR",
    "Vietnam": "VNM", "Iran": "IRN", "Syria": "SYR", "Laos": "LAO", "Moldova": "MDA", "North Macedonia": "MKD",
    "Macedonia": "MKD", "Eswatini": "SWZ", "Swaziland": "SWZ", "East Timor": "TLS", "Timor-Leste": "TLS",
    "Cape Verde": "CPV", "The Gambia": "GMB", "Gambia": "GMB", "The Bahamas": "BHS", "Bahamas": "BHS",
    "Brunei": "BRN", "Bolivia": "BOL", "Venezuela": "VEN", "Tanzania": "TZA", "West Germany": "DEU",
    "Germany": "DEU", "UAE": "ARE", "United Arab Emirates": "ARE", "Saudi Arabia": "SAU", "Netherlands": "NLD",
    "the Netherlands": "NLD", "Bosnia and Herzegovina": "BIH", "Bosnia": "BIH", "Palestine": None,
    "State of Palestine": None, "Kosovo": None, "Vatican City": None, "Philippines": "PHL",
    "South Sudan": "SSD", "Sudan": "SDN", "Libya": "LBY", "Kyrgyzstan": "KGZ", "São Tomé and Príncipe": "STP",
}.items()})
IOC = {"GER": "DEU", "NED": "NLD", "SUI": "CHE", "POR": "PRT", "GRE": "GRC", "DEN": "DNK", "CRO": "HRV",
       "BUL": "BGR", "LAT": "LVA", "SLO": "SVN", "RSA": "ZAF", "UAE": "ARE", "KSA": "SAU", "INA": "IDN",
       "MAS": "MYS", "PHI": "PHL", "CHI": "CHL", "URU": "URY", "PAR": "PRY", "ALG": "DZA", "NGR": "NGA",
       "UK": "GBR", "US": "USA", "ROK": "KOR", "ROC": "TWN", "PRC": "CHN", "TPE": "TWN", "IRI": "IRN",
       "VIE": "VNM", "MGL": "MNG", "BAN": "BGD", "SRI": "LKA", "NEP": "NPL", "MYA": "MMR", "CAM": "KHM"}
SKIP = re.compile(r"captur|non-state|non state|potential|future|cancel|evaluat|failed|unknown|proposed|bid|order|"
                  r"interest|leased? from|test|competition|prospective|planned|rebel|militant|insurgent|armed groups", re.I)
FORMER = re.compile(r"former|retired|past|historical", re.I)
SERVICE = re.compile(r"\b(Army|Air Force|Navy|Naval|Marine|Marines|Corps|Guard|Air Arm|Aviation|Defence Force|Defense Force|"
                     r"Border|Police|Gendarmerie|Coast)\b")
FLAG = re.compile(r"\{\{\s*(?:flag|flagicon|flagcountry|flagu|flagdeco|flag icon|flagcountry\s*)\s*\|\s*([^|}]+)", re.I)
CODE_T = re.compile(r"\{\{\s*([A-Z]{2,3})\s*\}\}")


def to_iso(name):
    n = re.sub(r"\s+", " ", name.replace("_", " ")).strip()
    if n in ISO:
        return n
    if n.upper() in IOC:
        return IOC[n.upper()]
    return NAME.get(n.lower())


def fetch(title, out):
    if out.exists():
        return json.loads(out.read_text(encoding="utf-8"))
    q = urllib.parse.urlencode({"action": "parse", "page": title, "prop": "wikitext", "redirects": 1,
                                "format": "json", "formatversion": 2})
    for attempt in range(5):
        try:
            req = urllib.request.Request(f"https://en.wikipedia.org/w/api.php?{q}", headers=UA)
            with urllib.request.urlopen(req, timeout=30) as r:
                out.write_bytes(r.read())
            time.sleep(1.5)
            return json.loads(out.read_text(encoding="utf-8"))
        except Exception:  # noqa: BLE001
            time.sleep(6 * (attempt + 1))
    return {}


def section(t, pattern, level=2):
    eq = "=" * level
    m = re.search(rf"^{eq}\s*({pattern})\s*{eq}\s*$", t, re.M | re.I)
    if not m:
        return None
    rest = t[m.end():]
    end = re.search(rf"\n{eq}[^=]", rest)
    return rest[: end.start()] if end else rest


def parse_ops(text):
    """[(iso3, role, [services])] in order of appearance."""
    rows, mode, cur = [], "operator", None
    for ln in text.split("\n"):
        s = ln.strip()
        h = re.match(r"^(={2,5})\s*(.+?)\s*\1$", s)
        if h:
            title = clean(h.group(2))
            if FORMER.search(title):
                mode = "former"
            elif SKIP.search(title):
                mode = "skip"
            elif re.search(r"current|operator|active|military|government|user", title, re.I):
                mode = "operator"
            # a heading may itself be a country
            iso = None
            fm = FLAG.search(h.group(2)) or CODE_T.search(h.group(2))
            if fm:
                iso = to_iso(fm.group(1))
            elif to_iso(title):
                iso = to_iso(title)
            if iso and mode != "skip":
                cur = [iso, mode, []]; rows.append(cur)
            elif not iso:
                cur = None
            continue
        if mode == "skip" or not s or s[0] not in ";*:|{!#":
            continue
        if re.search(r"captur|seized|abandoned|ordered|on order|to be delivered|non-state", clean(s), re.I):
            cur = None
            continue
        fm = FLAG.search(s) or CODE_T.search(s)
        iso = to_iso(fm.group(1)) if fm else None
        if not iso and s.startswith(";"):
            iso = to_iso(clean(s[1:]).split(" – ")[0].split(":")[0])
        if iso:
            cur = [iso, mode, []]; rows.append(cur)
            rest = clean(s)
        elif cur:
            rest = clean(s)
        else:
            continue
        for sv in re.findall(r"\[\[(?:[^|\]]*\|)?([^\]]+)\]\]", s):
            if SERVICE.search(sv) and len(sv) < 60 and sv not in cur[2] and len(cur[2]) < 3:
                cur[2].append(clean(sv))
        _ = rest
    out, seen = [], {}
    for iso, role, svcs in rows:
        if iso in seen:
            prev = seen[iso]
            if prev[1] == "former" and role == "operator":
                prev[1] = "operator"
            for x in svcs:
                if x not in prev[2] and len(prev[2]) < 3:
                    prev[2].append(x)
            continue
        item = [iso, role, list(svcs)]
        seen[iso] = item
        out.append(item)
    return out


DEMONYM = {"American": "USA", "United States": "USA", "US ": "USA", "Royal Navy": "GBR", "Royal Air Force": "GBR",
           "British": "GBR", "Royal Australian": "AUS", "Australian": "AUS", "Royal Canadian": "CAN", "Canadian": "CAN",
           "Indian": "IND", "French": "FRA", "Italian": "ITA", "German": "DEU", "Brazilian": "BRA", "Russian": "RUS",
           "Pakistan": "PAK", "People's Liberation Army": "CHN", "Chinese": "CHN", "Japan": "JPN", "Republic of Korea": "KOR",
           "South Korean": "KOR", "Turkish": "TUR", "Hellenic": "GRC", "Egyptian": "EGY", "Moroccan": "MAR",
           "Algerian": "DZA", "Spanish": "ESP", "Swedish": "SWE", "Israeli": "ISR", "Israel": "ISR", "South African": "ZAF",
           "Norwegian": "NOR", "Royal Netherlands": "NLD", "Dutch": "NLD", "Polish": "POL", "Royal Thai": "THA",
           "Indonesian": "IDN", "Royal Malaysian": "MYS", "Republic of Singapore": "SGP", "Chilean": "CHL",
           "Argentine": "ARG", "Mexican": "MEX", "Colombian": "COL", "Portuguese": "PRT", "Danish": "DNK", "Finnish": "FIN",
           "Saudi": "SAU", "Qatari": "QAT", "Emirati": "ARE", "Kuwait": "KWT", "Omani": "OMN", "Iranian": "IRN",
           "Ukrainian": "UKR", "Romanian": "ROU", "Hungarian": "HUN", "Czech": "CZE", "Slovak": "SVK", "Bulgarian": "BGR",
           "Philippine": "PHL", "Vietnam": "VNM", "Bangladesh": "BGD", "Myanmar": "MMR", "Nigerian": "NGA"}


def infobox_users(t):
    """Fallback: users named in the infobox (operators / primary user / more users / used by)."""
    from wiki_fill import find_template, params
    raw = ""
    for names in (["Infobox ship class overview", "Infobox ship/class overview"], ["Infobox ship career", "Infobox ship/career"],
                  ["Infobox aircraft", "Infobox aircraft type", "Infobox aircraft begin"], ["Infobox weapon"]):
        b = find_template(t, names)
        if b:
            p = params(b)
            for k in ("operators", "operator", "primary user", "more users", "used by", "owner", "country"):
                raw += "\n" + p.get(k, "")
    raw = re.sub(r"<ref[^>]*/>|<ref[^>]*>[\s\S]*?</ref>|<!--[\s\S]*?-->", "", raw)
    out, seen = [], set()
    names = [m for m in re.findall(r"\{\{\s*(?:navy|army|air force|flag\w*|flag icon)\s*\|\s*([^|}]+)", raw, re.I)]
    names += re.findall(r"\[\[(?:[^|\]]*\|)?([^\]]+)\]\]", raw)
    names += [x for x in re.split(r"<br\s*/?>|,|\n|;", clean(raw))]
    for n in names:
        n = n.strip()
        if not n or re.search(r"captur|see ", n, re.I):
            continue
        iso = to_iso(n)
        if not iso:
            iso = next((v for k, v in DEMONYM.items() if k.lower() in n.lower()), None)
        if iso and iso not in seen:
            seen.add(iso); out.append([iso, "operator", []])
    return out


OVERRIDE = {"mark-i-tank": ["GBR"], "admiral-kuznetsov": ["RUS"], "liaoning-carrier": ["CHN"]}


def main(cache: Path, dry: bool):
    total = 0
    for f in sorted(DATA.glob("*/*.json")):
        e = json.loads(f.read_text(encoding="utf-8"))
        if e["domain"] == "systems" and e.get("country", "").startswith("Multi"):
            continue
        wi = next((i for i, s in enumerate(e.get("sources", [])) if "wikipedia.org" in s.get("url", "")), None)
        if wi is None:
            continue
        title = urllib.parse.unquote(e["sources"][wi]["url"].split("/wiki/", 1)[1])
        doc = fetch(title, cache / f"{e['slug']}.json")
        t = doc.get("parse", {}).get("wikitext", "")
        body = section(t, r"Operators?|Operators and units|Users|Operational users|Operators and service")
        if body is None:
            body = section(t, r"Operators?|Users", level=3) or ""
        main_link = re.search(r"\{\{\s*(?:main|see also|further)\s*\|\s*([^|}]*operators[^|}]*)", body, re.I)
        list_title = None
        if main_link:
            list_title = main_link.group(1).strip()
            ld = fetch(list_title, cache / f"ops-{e['slug']}.json")
            lt = ld.get("parse", {}).get("wikitext", "")
            if lt:
                body = body + "\n" + lt
        ops = parse_ops(body)
        if not ops:
            ops = infobox_users(t)
        if e["slug"] in OVERRIDE:
            ops = [[iso, "operator", []] for iso in OVERRIDE[e["slug"]]]
        if not ops and e["domain"] != "systems":
            ops = [[iso, "operator", []] for iso in e.get("origin", [])]
        if not ops:
            print(f"{e['slug']:34} none"); continue
        if list_title:
            url = "https://en.wikipedia.org/wiki/" + urllib.parse.quote(list_title.replace(" ", "_"))
            if not any(s.get("url") == url for s in e["sources"]):
                e["sources"].append({"label": f"Wikipedia — {list_title}", "url": url, "read": "2 Dec 2026",
                                     "kind": "wikipedia"})
        existing = e.setdefault("operators", [])
        have = {o["iso3"] for o in existing}
        origin = set(e.get("origin", []))
        added = 0
        for iso, role, svcs in ops:
            if iso in have:
                continue
            row = {"iso3": iso, "role": "primary" if role == "operator" and iso in origin else role}
            if svcs:
                row["notes"] = "; ".join(svcs)
            existing.append(row)
            have.add(iso); added += 1
        if added:
            src = "Wikipedia's operator list" + (f" ({list_title})" if list_title else "")
            note = f"Countries added from {src}, read 2 Dec 2026; not cross-checked. Captured, non-state and on-order users are not listed."
            e["operatorsNote"] = (e.get("operatorsNote", "") + " " + note).strip() if e.get("lastVerified") else note
        total += added
        print(f"{e['slug']:34} +{added:3}  {' '.join(o[0] for o in ops[:12])}")
        if not dry:
            f.write_text(json.dumps(e, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("operators added:", total)


if __name__ == "__main__":
    main(Path(sys.argv[1]), "--dry" in sys.argv)

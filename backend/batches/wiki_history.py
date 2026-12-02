"""Add variants, milestones and combat history from Wikipedia to unverified entries.

Usage: python batches/wiki_history.py <cache_dir> [--dry]

* Variants: the article's "Variants" section (sub-headings or bold bullet items) — name + first sentence.
* Milestones: infobox dates (first flight, service entry, production, retirement, laid down/launched/commissioned).
* Combat history: the infobox "wars" list (land systems).
Existing items are kept; new ones cite the entry's Wikipedia source. Entries are not stamped lastVerified.
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
sys.path.insert(0, str(Path(__file__).resolve().parent))
from validate_data import _sort_key  # noqa: E402
from wiki_fill import DATA, clean, expand, find_template, params, split_top  # noqa: E402

MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
MON_RE = r"(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:tember)?|Sept|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)"


# ---------------------------------------------------------------- text helpers
def start_dates(raw):
    """Turn {{Start date|1997|09|07}}-style templates into '7 Sep 1997' before cleaning."""
    def rep(m):
        args = [a.strip() for a in split_top(m.group(1))[1:] if "=" not in a]
        nums = [a for a in args if a.isdigit()]
        if not nums:
            return ""
        y = nums[0]
        mo = int(nums[1]) if len(nums) > 1 and 1 <= int(nums[1]) <= 12 else None
        d = int(nums[2]) if len(nums) > 2 else None
        return " ".join(str(x) for x in ([d] if d and mo else []) + ([MONTHS[mo - 1]] if mo else []) + [y])
    return re.sub(r"\{\{((?:start|end) date(?: and age)?[^{}]*)\}\}", rep, raw or "", flags=re.I)


def norm_date(text):
    """First date in the text, as '7 Sep 1997', 'Sep 1997', '1997' or '1996–2011'; None if none found."""
    t = text or ""
    m = re.search(r"(\d{1,2}) " + MON_RE + r",? (\d{4})", t)
    if m:
        return f"{int(m.group(1))} {m.group(2)[:3]} {m.group(3)}"
    m = re.search(MON_RE + r" (\d{1,2}), (\d{4})", t)
    if m:
        return f"{int(m.group(2))} {m.group(1)[:3]} {m.group(3)}"
    m = re.search(MON_RE + r" (\d{4})", t)
    if m:
        return f"{m.group(1)[:3]} {m.group(2)}"
    m = re.search(r"\b(1[89]\d\d|20\d\d)s\b", t)
    if m:
        return m.group(0)
    m = re.search(r"\b(1[89]\d\d|20\d\d)\b", t)
    return m.group(1) if m else None


def year_range(text):
    """('1996', '2011') or ('1979', None) for open ranges, from '1996–2011' / '1979–present'."""
    m = re.search(r"\b(1[89]\d\d|20\d\d)\s*[–—-]\s*(1[89]\d\d|20\d\d|present)", text or "", re.I)
    if m:
        return m.group(1), (None if m.group(2).lower() == "present" else m.group(2))
    y = norm_date(text)
    return (y[-4:], "") if y else (None, None)


def prose(raw):
    """Clean wikitext prose and keep its first sentence."""
    v = re.sub(r"<ref[^>]*/>|<ref[^>]*>[\s\S]*?</ref>|<!--[\s\S]*?-->", "", raw)
    for _ in range(6):
        v = re.sub(r"\{\{([^{}]*)\}\}", lambda m: expand(m.group(1)), v)
    v = re.sub(r"\[\[(?:File|Image):[^\]]*(?:\[\[[^\]]*\]\][^\]]*)*\]\]", "", v)
    v = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", v)
    v = re.sub(r"\[https?://\S+ ([^\]]*)\]", r"\1", v)
    v = re.sub(r"</?[a-z][^>]*>", "", v).replace("&nbsp;", " ").replace("'''", "").replace("''", "")
    v = re.sub(r"\s+", " ", v).strip(" :–—-;")
    m = re.search(r"^(.{25,}?[a-z0-9\)%])\.(?=\s+[A-Z(\"]|$)", v)
    s = (m.group(1) + ".") if m else v
    if len(s) > 240:
        s = s[:237].rsplit(" ", 1)[0] + "…"
    return s


# ---------------------------------------------------------------- variants
SECTION = re.compile(r"^==\s*(Variants?|Versions|Variants and upgrades|Variants and derivatives|Models|Variants and versions)\s*==\s*$", re.M | re.I)
SKIP_HEAD = re.compile(r"^(overview|summary|comparison|specifications?|operators?|gallery|see also|notes|production|development)$", re.I)


def variants(t):
    m = SECTION.search(t)
    if not m:
        return []
    body = re.split(r"\n==[^=]", t[m.end():], maxsplit=1)[0]
    out = []
    heads = list(re.finditer(r"^(={3,4})\s*(.+?)\s*\1\s*$", body, re.M))
    if heads:
        for i, h in enumerate(heads):
            name = clean(h.group(2))
            chunk = body[h.end(): heads[i + 1].start() if i + 1 < len(heads) else len(body)]
            para = next((ln for ln in chunk.split("\n")
                         if ln.strip() and not re.match(r"\s*(\{\{|\[\[(File|Image)|\||\}\}|<!--|=)", ln)), "")
            note = prose(re.sub(r"^[*#:;]+\s*", "", para))
            if name and note and not SKIP_HEAD.match(name) and len(note) > 15:
                out.append({"name": name[:80], "note": note})
    else:
        for ln in body.split("\n"):
            b = re.match(r"^[*;]\s*'''(.+?)'''\s*[:–—-]?\s*(.*)$", ln)
            if b:
                name, note = clean(b.group(1)).strip(" :"), prose(b.group(2))
                if name and note and len(note) > 15:
                    out.append({"name": name[:80], "note": note})
    seen, uniq = set(), []
    for v in out:
        if v["name"].lower() not in seen:
            seen.add(v["name"].lower()); uniq.append(v)
    return uniq[:10]


# ---------------------------------------------------------------- milestones & combat
def infobox_all(t):
    p = {}
    for names in (["Infobox aircraft", "Infobox aircraft type", "Infobox aircraft begin"], ["Infobox weapon"],
                  ["Infobox ship class overview", "Infobox ship/class overview"],
                  ["Infobox ship career", "Infobox ship/career"]):
        body = find_template(t, names)
        if body:
            for k, v in params(body).items():
                p.setdefault(k, v)
    return p


def milestones(t, domain):
    p = infobox_all(t)
    out = []

    def add(date, text):
        if date:
            out.append({"date": date, "text": text})

    def d(key):
        return norm_date(clean(start_dates(p.get(key, ""))))

    if domain == "air":
        add(d("first flight"), "First flight.")
        add(d("introduction") or d("introduced"), "Enters service.")
        add(d("retired"), "Retired from service.")
        a, b = year_range(clean(p.get("produced") or p.get("production") or ""))
        if a and b:
            add(f"{a}–{b}", "Production period.")
    elif domain in ("land", "systems"):
        dd = clean(p.get("design date") or "")
        if re.fullmatch(r"(1[89]\d\d|20\d\d)s?", dd):
            add(dd, "Design work.")
        a, b = year_range(clean(p.get("production date") or ""))
        if a and b:
            add(f"{a}–{b}", "Production period.")
        elif a and b is None:
            add(a, "Production begins.")
        s, _ = year_range(clean(p.get("service") or ""))
        add(s, "Enters service.")
    elif domain == "naval":
        a, b = year_range(clean(p.get("built range") or p.get("built") or ""))
        if a and b:
            add(f"{a}–{b}", "Ships of the class built.")
        elif a and b is None:
            add(a, "Construction of the class begins.")
        for k, txt in [("laid down", "Laid down."), ("launched", "Launched."), ("commissioned", "Commissioned."),
                       ("decommissioned", "Decommissioned.")]:
            add(d(k), txt)
        if not any(x["text"] == "Commissioned." for x in out):
            s, _ = year_range(clean(p.get("in commission") or p.get("in service") or ""))
            add(s, "First ship commissioned.")
    return out


WAR_YEARS = {
    "gulf war": "1990–1991", "iraq war": "2003–2011", "war in afghanistan": "2001–2021", "kosovo war": "1998–1999",
    "iran–iraq war": "1980–1988", "iran-iraq war": "1980–1988", "six-day war": "1967", "yom kippur war": "1973",
    "soviet–afghan war": "1979–1989", "soviet-afghan war": "1979–1989", "russo-ukrainian war": "2014–present",
    "russian invasion of ukraine": "2022–present", "syrian civil war": "2011–present", "yemeni civil war": "2014–present",
    "first chechen war": "1994–1996", "second chechen war": "1999–2009", "korean war": "1950–1953",
    "vietnam war": "1955–1975", "falklands war": "1982", "bosnian war": "1992–1995", "war in donbas": "2014–2022",
    "russo-georgian war": "2008", "first world war": "1914–1918", "world war i": "1914–1918",
    "second world war": "1939–1945", "world war ii": "1939–1945", "lebanese civil war": "1975–1990",
    "south african border war": "1966–1990", "angolan civil war": "1975–2002", "kargil war": "1999",
    "indo-pakistani war of 1971": "1971", "war in iraq": "2013–2017", "libyan civil war": "2011",
    "saudi arabian-led intervention in yemen": "2015–present", "israel–hamas war": "2023–present",
    "operation euphrates shield": "2016–2017", "operation olive branch": "2018", "second nagorno-karabakh war": "2020",
    "first nagorno-karabakh war": "1988–1994", "transnistria war": "1990–1992", "war in somalia": "2006–2009",
    "insurgency in khyber pakhtunkhwa": "2004–present", "ogaden war": "1977–1978", "battle of the somme": "1916",
    "battle of flers–courcelette": "1916", "battle of cambrai": "1917",
}


def combat(t, ref):
    body = find_template(t, ["Infobox weapon"])
    raw = params(body).get("wars", "") if body else ""
    raw = re.sub(r"<ref[^>]*/>|<ref[^>]*>[\s\S]*?</ref>|<!--[\s\S]*?-->", "", raw)
    raw = re.sub(r"\{\{\s*tree list(/end)?\s*\}\}", "", raw, flags=re.I)
    items = []
    for ln in raw.split("\n"):
        m = re.match(r"^\s*\*(?!\*)\s*(.+)$", ln)
        if m:
            items.append(m.group(1))
    if not items:  # comma / <br> separated
        items = [x for x in re.split(r"<br\s*/?>|, (?![^\[]*\]\])", raw) if x.strip()]
    out = []
    names = [n.strip() for it in items for n in clean(it).split("; ") if n.strip(" …")]
    for it in names:
        name = re.sub(r"\s*\(\d{4}[^)]*\)\s*$", "", it)
        years = None
        m = re.search(r"\((\d{4}(?:\s*[–-]\s*(?:\d{2,4}|present))?)\)", it)
        if m:
            years = m.group(1).replace("-", "–")
        if not years:
            years = WAR_YEARS.get(name.lower())
        if not years:
            m = re.search(r"\b(1[89]\d\d|20\d\d)\b", name)
            years = m.group(1) if m else None
        if name and years and len(name) < 90:
            out.append({"conflict": name, "years": years, "summary": "Listed on Wikipedia among the conflicts in which it has been used.",
                        "refs": [ref]})
    return out[:8]


def main(cache: Path, dry: bool):
    tv = tm = tc = 0
    for f in sorted(DATA.glob("*/*.json")):
        e = json.loads(f.read_text(encoding="utf-8"))
        if e.get("lastVerified"):
            continue
        cf = cache / f"{e['slug']}.json"
        if not cf.exists():
            continue
        t = json.loads(cf.read_text(encoding="utf-8"))["parse"]["wikitext"]
        wi = next(i for i, s in enumerate(e["sources"]) if "wikipedia.org" in s.get("url", ""))

        vs = e.setdefault("variants", [])
        have = {v["name"].lower() for v in vs}
        nv = [v for v in variants(t) if v["name"].lower() not in have][: max(0, 12 - len(vs))]
        vs.extend(nv)

        ms = e.setdefault("milestones", [])
        old_text = " ".join(m["text"].lower() for m in ms)
        keys = {"First flight.": "first flight", "Enters service.": "service", "Retired from service.": "retire",
                "Commissioned.": "commission", "First ship commissioned.": "commission", "Launched.": "launch",
                "Laid down.": "laid down", "Decommissioned.": "decommission"}
        nm = [m for m in milestones(t, e["domain"])
              if not (keys.get(m["text"]) and keys[m["text"]] in old_text)
              and not any(x["date"] == m["date"] and x["text"] == m["text"] for x in ms)]
        ms.extend(nm)
        ms.sort(key=lambda m: (_sort_key(m["date"]) or _sort_key("9999") or 0, m["date"]))

        ch = e.setdefault("combatHistory", [])
        hc = {c["conflict"].lower() for c in ch}
        nc = [c for c in combat(t, wi) if c["conflict"].lower() not in hc] if e["domain"] == "land" else []
        ch.extend(nc)
        for k in ("variants", "milestones", "combatHistory"):
            if not e[k]:
                del e[k]

        tv += len(nv); tm += len(nm); tc += len(nc)
        print(f"{e['slug']:34} variants +{len(nv):2}  milestones +{len(nm)}  combat +{len(nc)}")
        if not dry:
            f.write_text(json.dumps(e, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"added: variants {tv}, milestones {tm}, combat {tc}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), "--dry" in sys.argv)

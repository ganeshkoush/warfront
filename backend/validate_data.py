"""Data validator for the JSON source-of-truth files in backend/data/.

    python validate_data.py          # prints a summary; exit code 1 if there are errors
    pytest                           # runs it too (tests/test_validate_data.py)

HOW IT WORKS (for learning): each check reads the data and adds an Issue (level, rule, where, message). Nothing is
changed. Two levels:
  * error — breaks the rules for EVERY entry (duplicate slug, unknown country, image without licence, …). Must be 0.
  * warn  — the full quality bar (≥ 2 sources per number, fixed spec labels, units, alt text) for entries that have
            not been upgraded yet. Once an entry has "lastVerified", those same checks become ERRORS for it.

Example issue:  Issue(level='error', rule='operator-country', where='air/dassault-rafale', message='unknown ISO3 "XXX"')
"""
from __future__ import annotations

import json
import re
import sys
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path

BACKEND = Path(__file__).parent
DATA = BACKEND / "data"
MANIFEST = BACKEND.parent / "src" / "data" / "images.generated.json"

DOMAINS = {"air", "naval", "land", "systems"}
STATUS = {"prototype", "in-production", "in-service", "retired", "cancelled", "museum"}
OP_ROLE = {"primary", "operator", "former"}
FATE = {"building", "active", "reserve", "decommissioned", "lost", "museum"}
SOURCE_KIND = {"official", "reference", "museum", "wikipedia", "news"}
QTY_KIND = {"number_built", "number_planned", "unit_cost"}

# Fixed spec labels per domain (data/schema-proposal.md §2). Enforced as errors on verified entries.
VOCAB = {
    "air": {"Crew", "Length", "Wingspan", "Height", "Wing area", "Empty weight", "Max take-off weight", "Fuel capacity",
            "Engine", "Engines", "Max speed", "Cruise speed", "Combat radius", "Ferry range", "Service ceiling",
            "Climb rate", "g limits", "Radar", "Entered service", "Retired", "Rotor diameter", "Payload", "Endurance",
            "Manufacturer", "Base airframe", "Rotodome diameter", "Current variant"},
    "naval": {"Displacement", "Length", "Beam", "Draught", "Propulsion", "Speed", "Range", "Endurance", "Complement",
              "Aircraft carried", "Sensors", "Combat system", "Entered service", "Ships", "Test depth", "Launch method",
              "Design", "Roles", "Primary role", "Main armament", "Configuration", "Origin of hull", "Programme"},
    "land": {"Crew", "Passengers", "Weight", "Length", "Width", "Height", "Armour", "Main armament", "Secondary armament",
             "Engine", "Power-to-weight", "Speed (road)", "Range (road)", "Fording", "Entered service", "Number built", "Calibre",
             "Payload", "Configuration", "Bridge", "Amphibious", "Designed for", "Layout", "Variants"},
    "systems": {"Introduced", "Role", "Guidance type", "Range class", "Platforms", "Calibre", "Length", "Weight", "Developer",
                "Coverage", "Orbit", "Principle", "Radar", "First ship", "Common uses", "Funding agency", "Technique",
                "Designer", "Target cipher", "Core practices", "Branches", "Initial services", "Operator",
                "Current generation", "Layer", "Flight phases", "Examples", "Key 1940 advance", "Diameter",
                "Launch vehicle", "Example system"},
}
DATE_RE = re.compile(r"^(\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}|(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}|\d{4}s?|\d{4}[–-]\d{4})$")
SLUG_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
LENGTH_LABELS = {"Length", "Wingspan", "Height", "Beam", "Draught", "Width", "Rotor diameter"}
METRIC_FIRST = re.compile(r"^([^:;]{1,30}: )?(c\. |~)?\d[\d,.]*(\s?(–|to|-)\s?\d[\d,.]*)?\s?m\b")
WITH_IMPERIAL = re.compile(r"\(\d[\d,.]* ?(ft|in)\b")
HAS_NUMBER = re.compile(r"\d")


@dataclass
class Issue:
    level: str
    rule: str
    where: str
    message: str


def _json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def _sort_key(date_text: str):
    for fmt in ("%d %b %Y", "%b %Y", "%Y"):
        try:
            return datetime.strptime(date_text[:11].strip(), fmt)
        except ValueError:
            continue
    m = re.match(r"(\d{4})", date_text)
    return datetime(int(m.group(1)), 1, 1) if m else None


def validate(data_dir: Path = DATA) -> list[Issue]:
    out: list[Issue] = []

    def add(level, rule, where, message):
        out.append(Issue(level, rule, where, message))

    countries = {c["iso3"] for c in _json(data_dir / "countries.json")}
    manifest = _json(MANIFEST) if MANIFEST.exists() else {}
    files = sorted((data_dir / "equipment").glob("*/*.json"))
    entries = [_json(p) for p in files]
    slugs = [e.get("slug") for e in entries]
    known = set(slugs)

    for path, e in zip(files, entries):
        slug = e.get("slug", path.stem)
        where = f"{e.get('domain', '?')}/{slug}"
        verified = bool(e.get("lastVerified"))
        bar = "error" if verified else "warn"   # quality-bar level for this entry

        # identity
        if slugs.count(slug) > 1:
            add("error", "unique-slug", where, "slug used twice")
        if not SLUG_RE.match(slug or ""):
            add("error", "slug-format", where, "lower-case words joined by hyphens")
        if path.stem != slug or path.parent.name != e.get("domain"):
            add("error", "file-name", where, f"file should be equipment/{e.get('domain')}/{slug}.json")
        for k in ("name", "domain", "category", "country", "milestone", "image", "summary", "significance"):
            if not str(e.get(k, "")).strip():
                add("error", "required", where, f"missing {k}")
        if e.get("domain") not in DOMAINS:
            add("error", "domain", where, f"unknown domain {e.get('domain')!r}")
        if not isinstance(e.get("year"), int) or not 1500 <= e["year"] <= datetime.now().year:
            add("error", "year", where, f"year {e.get('year')!r} out of range")
        if e.get("status") and e["status"] not in STATUS:
            add("error", "status", where, f"status must be one of {sorted(STATUS)}")

        # references
        sources = e.get("sources", [])
        if not sources:
            add("error", "references", where, "no references")
        urls = [s.get("url", "") for s in sources]
        if len(set(urls)) != len(urls):
            add("error", "reference-dupe", where, "same reference twice")
        for s in sources:
            if not s.get("url", "").startswith("https://"):
                add("error", "reference-url", where, f"not https: {s.get('url')}")
            if s.get("kind") and s["kind"] not in SOURCE_KIND:
                add("error", "reference-kind", where, f"kind must be one of {sorted(SOURCE_KIND)}")
            if verified and not s.get("read"):
                add("error", "reference-read", where, f"verified entry: add the date read for {s.get('label')}")

        # specs
        labels = [s["label"] for s in e.get("specs", [])]
        if len(set(labels)) != len(labels):
            add("error", "spec-dupe", where, "a spec label appears twice")
        numeric = [s for s in e.get("specs", []) if HAS_NUMBER.search(s.get("value", ""))]
        if verified and numeric and len(sources) < 2:  # unverified entries may rest on one public source
            add(bar, "two-sources", where, f"numeric specs need ≥ 2 sources (has {len(sources)})")
        for s in e.get("specs", []):
            if not s.get("value", "").strip():
                add("error", "spec-empty", where, f"empty value for {s['label']}")
            for r in s.get("refs", []) or []:
                if not 0 <= r < len(sources):
                    add("error", "spec-ref", where, f"{s['label']}: ref {r} is not a source position")
            if e.get("domain") in VOCAB and s["label"] not in VOCAB[e["domain"]]:
                add(bar, "spec-label", where, f"label {s['label']!r} is not in the {e['domain']} vocabulary")
            if s["label"] in LENGTH_LABELS and HAS_NUMBER.search(s["value"]):
                if not METRIC_FIRST.match(s["value"]):
                    add(bar, "units", where, f"{s['label']} {s['value']!r}: metric first, e.g. '15.06 m (49 ft 5 in)'")
                elif verified and not WITH_IMPERIAL.search(s["value"]):
                    add("error", "units", where, f"{s['label']} {s['value']!r}: add imperial in brackets")
            if verified and HAS_NUMBER.search(s["value"]) and len(set(s.get("refs") or [])) < 2 and not s.get("estimate"):
                add("error", "spec-two-sources", where, f"{s['label']}: verified numbers need refs to ≥ 2 sources")

        # countries: origin, co-developers, operators, variants
        for k in ("origin", "coDevelopers"):
            for iso in e.get(k, []):
                if iso not in countries:
                    add("error", "country", where, f"{k}: unknown ISO3 {iso!r}")
        if not e.get("origin") and not str(e.get("country", "")).startswith("Multi"):
            add("warn", "origin", where, f"no origin ISO3 (country text: {e.get('country')!r})")
        seen_ops = set()
        for o in e.get("operators", []):
            key = (o.get("iso3"), o.get("service"))
            if key in seen_ops:
                add("error", "operator-dupe", where, f"operator {key} listed twice")
            seen_ops.add(key)
            if o.get("iso3") not in countries:
                add("error", "operator-country", where, f"unknown ISO3 {o.get('iso3')!r}")
            if o.get("role", "operator") not in OP_ROLE:
                add("error", "operator-role", where, f"role must be one of {sorted(OP_ROLE)}")
            for q in ("ordered", "inService"):
                if o.get(q) and not o[q].get("asOf"):
                    add("error", "dated-quantity", where, f"{o.get('iso3')} {q}: needs asOf and ref")
        if e.get("domain") in {"air", "naval", "land"} and not e.get("operators"):
            add("warn", "operators", where, "no structured operators yet")
        for v in e.get("variants", []):
            if v.get("iso3") and v["iso3"] not in countries:
                add("error", "country", where, f"variant {v.get('name')}: unknown ISO3")

        # dates and chronology
        keys = []
        for m in e.get("milestones", []):
            if not DATE_RE.match(m.get("date", "")):
                add(bar, "date-format", where, f"milestone date {m.get('date')!r} (use '2 Feb 1974')")
            keys.append(_sort_key(m.get("date", "")))
        known_keys = [k for k in keys if k]
        if known_keys != sorted(known_keys):
            add("error", "chronology", where, "milestones are not in date order")
        for q in e.get("quantities", []):
            if q.get("kind") not in QTY_KIND or not q.get("asOf"):
                add("error", "quantity", where, f"quantity needs kind in {sorted(QTY_KIND)} and asOf")
        for s in e.get("ships", []):
            if s.get("fate") and s["fate"] not in FATE:
                add("error", "ship-fate", where, f"{s.get('name')}: fate must be one of {sorted(FATE)}")

        # links
        for k in ("related", "platforms"):
            for target in e.get(k, []):
                if target not in known:
                    add("error", "related-target", where, f"{k}: no entry {target!r}")

        # images: licence and credit from the pipeline manifest; alt text from the entry
        imgs = [{"key": e.get("image"), "alt": e.get("imageAlt")}] + list(e.get("images", []))
        for im in imgs:
            m = manifest.get(im.get("key"))
            if not m:
                add("error", "image", where, f"image {im.get('key')!r} not in images.generated.json")
            elif not (m.get("credit") and m.get("license") and m.get("page")):
                add("error", "image-licence", where, f"image {im.get('key')!r} lacks author, licence or source page")
            if not im.get("alt"):
                add(bar, "image-alt", where, f"image {im.get('key')!r} has no alt text")

    # profiles, glossary, treaties
    for p in sorted((data_dir / "profiles").glob("*.json")):
        d = _json(p)
        if d.get("iso3") not in countries:
            add("error", "country", f"profile/{p.stem}", "unknown ISO3")
    gs = [g["slug"] for g in _json(data_dir / "glossary.json")]
    if len(set(gs)) != len(gs):
        add("error", "unique-slug", "glossary", "duplicate slug")
    for t in _json(data_dir / "treaties.json"):
        if t.get("endYear") and t["endYear"] < t["signedYear"]:
            add("error", "chronology", f"treaty/{t['slug']}", "ends before it was signed")
    return out


def summary(issues: list[Issue]) -> list[str]:
    counts: dict[str, int] = {}
    for i in issues:
        counts[f"{i.level} · {i.rule}"] = counts.get(f"{i.level} · {i.rule}", 0) + 1
    return [f"{k}: {v}" for k, v in sorted(counts.items())]


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")  # Windows consoles default to a legacy code page
    issues = validate()
    errors = [i for i in issues if i.level == "error"]
    print("\n".join(summary(issues)) or "no issues")
    for i in errors:
        print(f"ERROR {i.where}: {i.message}")
    print(f"{len(errors)} errors, {len(issues) - len(errors)} warnings")
    sys.exit(1 if errors else 0)

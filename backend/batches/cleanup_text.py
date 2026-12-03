"""Tidy text artifacts left by the Wikipedia fill: empty brackets, stray semicolons, cut-off variant notes.

Run from backend/:  python batches/cleanup_text.py
Only edits text; never removes entries or fields.
"""
import glob
import json
import re

FIXES = [
    (re.compile(r"\(\s*[;,](\s*,)*\s*"), "("),          # "(; NATO" / "(, , \"Support"
    (re.compile(r"\s*;\s*\)"), ")"),                      # "Caracal;)"
    (re.compile(r"\(\s*\)\s*"), ""),                      # "()"
    (re.compile(r"\s*:-;\s*"), ": "),                     # "Radar :-; "
    (re.compile(r"\b(including|with|armed with|or|and);\s*"), r"\1 "),
    (re.compile(r",;\s*"), ": "),                         # "typically,; "
    (re.compile(r"\s+([,.;:])(?=\s|$)"), r"\1"),          # space before punctuation
    (re.compile(r"\s{2,}"), " "),
]


def clean(s: str) -> str:
    for pat, rep in FIXES:
        s = pat.sub(rep, s)
    return s.strip()


def trim_note(s: str) -> str:
    """A cut-off prose note ("… which …") ends at its last full sentence when it has one."""
    if not s.endswith("…") or "; " in s[-40:]:
        return s
    body = s[:-1].rstrip()
    a, b = body.rfind(". "), body.rfind(".) ")
    if b > a and b > 40:
        return body[: b + 2]
    if a > 40:
        return body[: a + 1]
    return s


changed = 0
for f in sorted(glob.glob("data/equipment/*/*.json")):
    with open(f, encoding="utf-8") as fh:
        e = json.load(fh)
    before = json.dumps(e, ensure_ascii=False)
    for s in e.get("specs", []):
        s["value"] = clean(s["value"])
    if e.get("description"):
        e["description"] = [clean(p) for p in e["description"]]
    for v in e.get("variants", []):
        v["note"] = trim_note(clean(v["note"]))
    for m in e.get("milestones", []):
        m["text"] = trim_note(clean(m["text"]))
    if json.dumps(e, ensure_ascii=False) != before:
        changed += 1
        with open(f, "w", encoding="utf-8") as fh:
            json.dump(e, fh, ensure_ascii=False, indent=2)
            fh.write("\n")
print("files changed:", changed)

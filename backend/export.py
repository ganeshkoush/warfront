"""Export the database back to the JSON shape the Next.js site uses.

    python export.py        # writes src/data/generated/library.json

Why: the API sleeps on the free host, and WARFRONT's policy is that the site never depends on an API at run time.
This snapshot is exactly what /api/equipment returns (same function, same camelCase shape), committed to git, so the
site can build from it when the API is unreachable.

Example item (shortened):
    {"slug": "f-16-fighting-falcon", "name": "F-16 Fighting Falcon", "domain": "air", "operators": [{"iso3": "USA", …}], …}
"""
import json
from datetime import date
from pathlib import Path

from sqlalchemy import select

from app.database import SessionLocal
from app.main import FULL, _countries, to_out
from app.models import Equipment

GEN = Path(__file__).parent.parent / "src" / "data" / "generated"
OUT = GEN / "library.json"            # everything — read on the server only (src/data/library.ts)
INDEX = GEN / "library-index.json"    # core TechEntry fields only — safe to import into browser code (src/data/tech.ts)
CORE = ("slug", "name", "domain", "category", "country", "manufacturer", "year", "milestone", "image", "summary",
        "significance", "specs", "facts", "sources")


def export() -> int:
    with SessionLocal() as db:
        items = db.scalars(select(Equipment).options(*FULL).order_by(Equipment.domain, Equipment.year, Equipment.slug)).all()
        cs = _countries(db)
        data = [to_out(i, cs).model_dump(by_alias=True, exclude_none=True) for i in items]
    today = date.today().isoformat()
    OUT.write_text(json.dumps({"generated": today, "count": len(data), "items": data}, ensure_ascii=False) + "\n", encoding="utf-8")
    slim = [{k: d[k] for k in CORE if k in d} | {"specs": [{k: s[k] for k in ("label", "value", "estimate") if k in s} for s in d["specs"]],
                                                   "sources": [{"label": s["label"], "url": s["url"]} for s in d["sources"]]} for d in data]
    INDEX.write_text(json.dumps({"generated": today, "count": len(slim), "items": slim}, ensure_ascii=False) + "\n", encoding="utf-8")
    return len(data)


if __name__ == "__main__":
    n = export()
    print(f"Exported {n} entries to {OUT.relative_to(Path(__file__).parent.parent)}")

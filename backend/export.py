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

OUT = Path(__file__).parent.parent / "src" / "data" / "generated" / "library.json"


def export() -> int:
    with SessionLocal() as db:
        items = db.scalars(select(Equipment).options(*FULL).order_by(Equipment.domain, Equipment.year, Equipment.slug)).all()
        cs = _countries(db)
        data = [to_out(i, cs).model_dump(by_alias=True, exclude_none=True) for i in items]
    OUT.write_text(json.dumps({"generated": date.today().isoformat(), "count": len(data), "items": data}, ensure_ascii=False) + "\n", encoding="utf-8")
    return len(data)


if __name__ == "__main__":
    n = export()
    print(f"Exported {n} entries to {OUT.relative_to(Path(__file__).parent.parent)}")

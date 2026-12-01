"""Load data/equipment.json into the database.

    python seed.py            # add new entries, update existing ones (matched by slug)
    python seed.py --reset    # wipe the equipment tables first, then load everything

Safe to run many times.
"""
import json
import sys
from pathlib import Path

from sqlalchemy import select

from app.database import Base, SessionLocal, engine
from app.models import Equipment, Source, Spec

DATA_FILE = Path(__file__).parent / "data" / "equipment.json"


def seed(reset: bool = False) -> tuple[int, int]:
    Base.metadata.create_all(engine)
    entries = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    created = updated = 0
    with SessionLocal() as db:
        if reset:
            for row in db.scalars(select(Equipment)).all():
                db.delete(row)
            db.commit()
        for e in entries:
            item = db.scalar(select(Equipment).where(Equipment.slug == e["slug"]))
            if item is None:
                item = Equipment(slug=e["slug"])
                db.add(item)
                created += 1
            else:
                updated += 1
            for field in ("name", "domain", "category", "country", "manufacturer", "year",
                          "milestone", "image", "summary", "significance"):
                setattr(item, field, e.get(field))
            item.facts = e.get("facts")
            item.specs = [Spec(position=i, label=s["label"], value=s["value"], estimate=bool(s.get("estimate")))
                          for i, s in enumerate(e.get("specs", []))]
            item.sources = [Source(position=i, label=s["label"], url=s["url"])
                            for i, s in enumerate(e.get("sources", []))]
        db.commit()
    return created, updated


if __name__ == "__main__":
    c, u = seed(reset="--reset" in sys.argv)
    print(f"Seeded: {c} created, {u} updated")

"""Load the JSON data files (the source of truth, in git) into the database.

    python seed.py            # migrate to the newest schema, then add new rows / update existing ones
    python seed.py --reset    # LOCAL ONLY: wipe the library tables first. Refuses to run against PostgreSQL.

Idempotent ("safe to run many times"): every row is matched by its natural key — slug for equipment, iso3 for countries,
id for eras — so running it twice gives the same database. Child lists (specs, operators, images …) are replaced as a
whole each time, so the database always mirrors the JSON exactly.

Example: after editing backend/data/equipment/naval/nimitz-class.json, run `python seed.py` — only that entry changes.
"""
import json
import sys
from pathlib import Path

from sqlalchemy import delete, select

from app.database import DATABASE_URL, SessionLocal
from app.migrate import upgrade_head
from app.models import (
    CombatUse, Country, CountryProfile, Equipment, EquipmentCountry, Era, Event, GlossaryTerm, Image, Milestone,
    Operator, ProfileSource, Quantity, Ship, Source, Spec, Treaty, Variant, EntryLink,
)

DATA = Path(__file__).parent / "data"
IMAGES = Path(__file__).parent.parent / "src" / "data" / "images.generated.json"


def load(rel: str):
    return json.loads((DATA / rel).read_text(encoding="utf-8"))


def equipment_files() -> list[dict]:
    return [json.loads(p.read_text(encoding="utf-8")) for p in sorted((DATA / "equipment").glob("*/*.json"))]


def image_row(key: str, pos: int, primary: bool, alt: str | None, manifest: dict, extra: dict | None = None) -> Image:
    """Copy licence and file details from the image pipeline's manifest, so they are never typed twice."""
    m = manifest.get(key, {})
    local = m.get("local") or {}
    e = extra or {}
    return Image(
        position=pos, is_primary=primary, key=key,
        local_base=local.get("base"), widths=local.get("widths"), width=local.get("w"), height=local.get("h"),
        author=m.get("credit"), licence=m.get("license"), licence_url=m.get("licenseUrl"),
        source_page=m.get("page"), original_file_url=m.get("file"), title=m.get("title"),
        alt_text=alt, credit_line=f"{m['credit']} — {m['license']}" if m.get("credit") and m.get("license") else None,
        date_read=m.get("read"), match_note=e.get("matchNote"),
    )


def seed(reset: bool = False) -> dict[str, int]:
    upgrade_head()
    manifest = json.loads(IMAGES.read_text(encoding="utf-8")) if IMAGES.exists() else {}
    counts = {"countries": 0, "equipment_created": 0, "equipment_updated": 0, "profiles": 0, "eras": 0, "glossary": 0, "treaties": 0}

    with SessionLocal() as db:
        if reset:
            if not DATABASE_URL.startswith("sqlite"):
                raise SystemExit("Refusing --reset on a non-SQLite database. Ask the owner first (safety rail 6).")
            db.execute(delete(Equipment))
            db.commit()

        # ── countries (needed first: operators and profiles point at them) ──
        for c in load("countries.json"):
            row = db.get(Country, c["iso3"]) or Country(iso3=c["iso3"])
            row.iso2, row.slug, row.name, row.region = c.get("iso2"), c["slug"], c["name"], c.get("region")
            db.merge(row)
            counts["countries"] += 1
        db.flush()

        # ── equipment, pass 1: the rows and their own child lists ──
        entries = equipment_files()
        by_slug: dict[str, Equipment] = {}
        for e in entries:
            item = db.scalar(select(Equipment).where(Equipment.slug == e["slug"]))
            if item is None:
                item = Equipment(slug=e["slug"])
                db.add(item)
                counts["equipment_created"] += 1
            else:
                counts["equipment_updated"] += 1
                # Remove the old child rows FIRST. If we only reassigned the lists, SQLAlchemy could insert the new
                # operators before deleting the old ones, briefly breaking the "each operator once" rule
                # (UNIQUE equipment_id + iso3 + service). Clearing and flushing makes the order explicit.
                for rel in ("specs", "sources", "quantities", "countries", "operators", "variants", "milestones",
                            "combat_history", "ships", "images", "links"):
                    setattr(item, rel, [])
                db.flush()
            for field in ("name", "domain", "category", "country", "manufacturer", "year", "milestone", "image",
                          "summary", "significance", "facts", "designation", "nickname", "subcategory", "status",
                          "generation", "designer", "family", "role", "retired", "description", "avionics", "sensors", "builders"):
                setattr(item, field, e.get(field))
            item.first_flight = e.get("firstFlight")
            item.entered_service = e.get("enteredService")
            item.last_verified = e.get("lastVerified")
            item.armament_types = e.get("armamentTypes")
            item.treaty_context = e.get("treatyContext")
            item.operators_note = e.get("operatorsNote")
            item.specs = [Spec(position=i, label=s["label"], value=s["value"], estimate=bool(s.get("estimate")),
                               refs=s.get("refs"), as_of=s.get("asOf"), note=s.get("note"))
                          for i, s in enumerate(e.get("specs", []))]
            item.sources = [Source(position=i, label=s["label"], url=s["url"], read_on=s.get("read"), kind=s.get("kind"))
                            for i, s in enumerate(e.get("sources", []))]
            item.countries = [EquipmentCountry(iso3=c, role="origin") for c in dict.fromkeys(e.get("origin", []))] + \
                             [EquipmentCountry(iso3=c, role="co-developer") for c in dict.fromkeys(e.get("coDevelopers", []))]
            item.quantities = [Quantity(kind=q["kind"], value=str(q["value"]), as_of=q["asOf"], source_ref=q.get("ref"),
                                        estimate=bool(q.get("estimate")), label=q.get("label"))
                               for q in e.get("quantities", [])]
            item.operators = [
                Operator(position=i, iso3=o["iso3"], service=o.get("service"), role=o.get("role", "operator"), years=o.get("years"),
                         ordered_value=(o.get("ordered") or {}).get("value"), ordered_as_of=(o.get("ordered") or {}).get("asOf"),
                         ordered_ref=(o.get("ordered") or {}).get("ref"),
                         in_service_value=(o.get("inService") or {}).get("value"), in_service_as_of=(o.get("inService") or {}).get("asOf"),
                         in_service_ref=(o.get("inService") or {}).get("ref"), in_service_estimate=(o.get("inService") or {}).get("estimate"),
                         notes=o.get("notes"))
                for i, o in enumerate(e.get("operators", []))
            ]
            item.variants = [Variant(position=i, name=v["name"], years=v.get("years"), note=v["note"], iso3=v.get("iso3"))
                             for i, v in enumerate(e.get("variants", []))]
            item.milestones = [Milestone(position=i, date_text=x["date"], text=x["text"]) for i, x in enumerate(e.get("milestones", []))]
            item.combat_history = [CombatUse(position=i, conflict=c["conflict"], years=c["years"], summary=c["summary"], refs=c.get("refs"))
                                   for i, c in enumerate(e.get("combatHistory", []))]
            item.ships = [Ship(position=i, name=s["name"], pennant=s.get("pennant"), flight=s.get("flight"), is_lead=bool(s.get("lead")),
                               laid_down=s.get("laidDown"), launched=s.get("launched"), commissioned=s.get("commissioned"),
                               fate=s.get("fate"), homeport_region=s.get("homeportRegion"), note=s.get("note"))
                          for i, s in enumerate(e.get("ships", []))]
            # images: the primary photo (`image`) first, then the gallery (`images`)
            item.images = [image_row(e["image"], 0, True, e.get("imageAlt"), manifest, e.get("imageMeta"))] + [
                image_row(g["key"], i + 1, False, g.get("alt"), manifest, g) for i, g in enumerate(e.get("images", []))
            ]
            by_slug[e["slug"]] = item
        db.flush()

        # ── equipment, pass 2: links between entries (all rows now have ids) ──
        for e in entries:
            item = by_slug[e["slug"]]
            links = [("related", s) for s in e.get("related", [])] + [("platform", s) for s in e.get("platforms", [])]
            item.links = [EntryLink(from_id=item.id, to_id=by_slug[s].id, kind=k) for k, s in dict.fromkeys(links) if s in by_slug]

        # ── country profiles ──
        for p in sorted((DATA / "profiles").glob("*.json")):
            d = json.loads(p.read_text(encoding="utf-8"))
            row = db.get(CountryProfile, d["iso3"]) or CountryProfile(iso3=d["iso3"])
            for f in ("overview", "air", "naval", "land", "systems", "history", "inventory", "branches", "founded", "industry", "alliances"):
                setattr(row, f, d.get(f))
            row.last_verified = d.get("lastVerified")
            row.sources = [ProfileSource(position=i, label=s["label"], url=s["url"], read_on=s.get("read"), kind=s.get("kind"))
                           for i, s in enumerate(d.get("sources", []))]
            db.merge(row)
            counts["profiles"] += 1

        # ── history eras and their events ──
        for i, era in enumerate(load("history/eras.json")):
            row = db.get(Era, era["id"]) or Era(id=era["id"])
            row.position, row.index_label, row.name, row.span = i, era.get("index"), era["name"], era["span"]
            row.image, row.image_alt, row.summary = era.get("image"), era.get("imageAlt"), era["summary"]
            row.events = [Event(position=j, date_text=ev["date"], title=ev["title"], text=ev["text"], countries=ev.get("countries"),
                                links=ev.get("links"), sources=ev.get("sources"))
                          for j, ev in enumerate(era.get("events", []))]
            db.merge(row)
            counts["eras"] += 1

        # ── glossary and treaties ──
        for g in load("glossary.json"):
            db.merge(GlossaryTerm(slug=g["slug"], term=g["term"], aliases=g.get("aliases"), grp=g["group"], short=g["short"],
                                  source_label=g["source"]["label"], source_url=g["source"]["url"]))
            counts["glossary"] += 1
        for t in load("treaties.json"):
            db.merge(Treaty(slug=t["slug"], name=t["name"], short=t["short"], grp=t["group"], signed=t["signed"], signed_year=t["signedYear"],
                            in_force=t.get("inForce"), end_year=t.get("endYear"), status=t["status"], status_note=t["statusNote"],
                            parties=t["parties"], what=t["what"], source_label=t["source"]["label"], source_url=t["source"]["url"]))
            counts["treaties"] += 1
        db.commit()
    return counts


if __name__ == "__main__":
    c = seed(reset="--reset" in sys.argv)
    print("Seeded:", ", ".join(f"{k} {v}" for k, v in c.items()))

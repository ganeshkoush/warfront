"""WARFRONT API (FastAPI).

Run locally:   python seed.py   then   uvicorn app.main:app --reload
API docs:      http://127.0.0.1:8000/docs   (interactive, generated automatically)

The database structure is managed by Alembic migrations (app/migrate.py), not by create_all() at start-up.
"""
import os
import secrets

from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import asc, desc, func, or_, select
from sqlalchemy.orm import Session, selectinload

from .database import get_db
from .models import (
    Country, CountryProfile, Equipment, EquipmentCountry, EntryLink, Era, GlossaryTerm, Operator, Source, Spec, Treaty,
)
from .schemas import (
    CategoryCount, CountryCount, CountryOut, DomainSummary, EquipmentIn, EquipmentOut, EquipmentPage, EraOut,
    GlossaryOut, OperatedItem, TreatyOut,
)

app = FastAPI(title="WARFRONT API", version="2.0.0",
              description="Open-data military technology library. Figures carry sources; nothing is real-time.")

_origins = [o.strip() for o in os.environ.get("CORS_ORIGINS", "http://localhost:3000,http://localhost:3210").split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=_origins, allow_methods=["GET", "POST", "PUT", "DELETE"], allow_headers=["*"])


def require_admin(x_admin_token: str | None = Header(default=None)) -> None:
    """Protects write endpoints. Send header  X-Admin-Token: <ADMIN_TOKEN>."""
    expected = os.environ.get("ADMIN_TOKEN")
    if not expected or expected == "change-me":
        raise HTTPException(503, "ADMIN_TOKEN is not configured on the server")
    if not x_admin_token or not secrets.compare_digest(x_admin_token, expected):
        raise HTTPException(401, "Invalid admin token")


@app.get("/health")
def health(db: Session = Depends(get_db)):
    db.execute(select(1))
    return {"status": "ok"}


# ───────────────────────────── helpers ─────────────────────────────

FULL = (
    selectinload(Equipment.specs), selectinload(Equipment.sources), selectinload(Equipment.quantities),
    selectinload(Equipment.countries), selectinload(Equipment.operators), selectinload(Equipment.variants),
    selectinload(Equipment.milestones), selectinload(Equipment.combat_history), selectinload(Equipment.ships),
    selectinload(Equipment.images), selectinload(Equipment.links).selectinload(EntryLink.target),
)


def _countries(db: Session) -> dict[str, Country]:
    return {c.iso3: c for c in db.scalars(select(Country))}


def to_out(e: Equipment, countries: dict[str, Country]) -> EquipmentOut:
    """Database row → API shape. Operators get the country name and page slug, so the site can link them."""
    def dated(value, as_of, ref, estimate=False):
        return {"value": value, "as_of": as_of, "ref": ref, "estimate": bool(estimate)} if value else None

    return EquipmentOut.model_validate({
        **{c: getattr(e, c) for c in (
            "slug", "name", "domain", "category", "country", "manufacturer", "year", "milestone", "image", "summary",
            "significance", "facts", "designation", "nickname", "subcategory", "status", "generation", "designer",
            "family", "role", "first_flight", "entered_service", "retired", "last_verified", "description",
            "armament_types", "avionics", "sensors", "builders", "treaty_context", "operators_note")},
        "specs": e.specs,
        "sources": [{"label": s.label, "url": s.url, "read_on": s.read_on, "kind": s.kind} for s in e.sources],
        "origin": [c.iso3 for c in e.countries if c.role == "origin"],
        "co_developers": [c.iso3 for c in e.countries if c.role == "co-developer"],
        "quantities": e.quantities,
        "operators": [{
            "iso3": o.iso3, "country": countries[o.iso3].name if o.iso3 in countries else None,
            "slug": countries[o.iso3].slug if o.iso3 in countries else None,
            "service": o.service, "role": o.role, "years": o.years, "notes": o.notes,
            "ordered": dated(o.ordered_value, o.ordered_as_of, o.ordered_ref),
            "in_service": dated(o.in_service_value, o.in_service_as_of, o.in_service_ref, o.in_service_estimate),
        } for o in e.operators],
        "variants": e.variants,
        "milestones": [{"date": m.date_text, "text": m.text} for m in e.milestones],
        "combat_history": e.combat_history,
        "ships": e.ships,
        "images": [{
            "key": i.key, "is_primary": i.is_primary, "alt": i.alt_text, "credit": i.author, "license": i.licence,
            "license_url": i.licence_url, "page": i.source_page, "file": i.original_file_url, "title": i.title,
            "credit_line": i.credit_line,
            "local": {"base": i.local_base, "widths": i.widths, "w": i.width, "h": i.height} if i.local_base else None,
        } for i in e.images],
        "links": [{"slug": l.target.slug, "name": l.target.name, "domain": l.target.domain, "kind": l.kind} for l in e.links],
    })


# ───────────────────────────── equipment ─────────────────────────────

SORTS = {"year": Equipment.year, "name": Equipment.name, "country": Equipment.country}


@app.get("/api/equipment", response_model=EquipmentPage, response_model_by_alias=True, response_model_exclude_none=True)
def list_equipment(
    domain: str | None = Query(None, description="air | naval | land | systems"),
    country: str | None = Query(None, description="display text, e.g. 'United States'"),
    category: str | None = None,
    subcategory: str | None = Query(None, description="fixed vocabulary, e.g. fighter, destroyer, MBT"),
    status: str | None = Query(None, description="prototype | in-production | in-service | retired | cancelled | museum"),
    operator: str | None = Query(None, description="ISO3 of an operating country, e.g. IND"),
    origin: str | None = Query(None, description="ISO3 of the country of origin"),
    manufacturer: str | None = None,
    q: str | None = Query(None, description="search in name, summary, country, manufacturer"),
    year_from: int | None = None,
    year_to: int | None = None,
    sort: str = Query("year", pattern="^(year|name|country)$"),
    order: str = Query("asc", pattern="^(asc|desc)$"),
    limit: int = Query(50, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    stmt = select(Equipment)
    if domain:
        stmt = stmt.where(Equipment.domain == domain)
    if country:
        stmt = stmt.where(func.lower(Equipment.country) == country.lower())
    if category:
        stmt = stmt.where(func.lower(Equipment.category) == category.lower())
    if subcategory:
        stmt = stmt.where(func.lower(Equipment.subcategory) == subcategory.lower())
    if status:
        stmt = stmt.where(Equipment.status == status)
    if operator:
        stmt = stmt.where(Equipment.id.in_(select(Operator.equipment_id).where(Operator.iso3 == operator.upper())))
    if origin:
        stmt = stmt.where(Equipment.id.in_(select(EquipmentCountry.equipment_id).where(EquipmentCountry.iso3 == origin.upper())))
    if manufacturer:
        stmt = stmt.where(Equipment.manufacturer.ilike(f"%{manufacturer}%"))
    if year_from is not None:
        stmt = stmt.where(Equipment.year >= year_from)
    if year_to is not None:
        stmt = stmt.where(Equipment.year <= year_to)
    if q:
        like = f"%{q}%"
        stmt = stmt.where(or_(Equipment.name.ilike(like), Equipment.summary.ilike(like),
                              Equipment.country.ilike(like), Equipment.manufacturer.ilike(like)))

    total = db.scalar(select(func.count()).select_from(stmt.subquery()))
    direction = asc if order == "asc" else desc
    items = db.scalars(stmt.order_by(direction(SORTS[sort]), Equipment.slug).options(*FULL).limit(limit).offset(offset)).all()
    cs = _countries(db)
    return EquipmentPage(total=total or 0, limit=limit, offset=offset, items=[to_out(i, cs) for i in items])


@app.get("/api/equipment/{slug}", response_model=EquipmentOut, response_model_by_alias=True, response_model_exclude_none=True)
def get_equipment(slug: str, db: Session = Depends(get_db)):
    item = db.scalar(select(Equipment).where(Equipment.slug == slug).options(*FULL))
    if not item:
        raise HTTPException(404, f"No equipment with slug '{slug}'")
    return to_out(item, _countries(db))


@app.get("/api/equipment/{slug}/related", response_model=list[OperatedItem], response_model_by_alias=True)
def related(slug: str, db: Session = Depends(get_db)):
    """Explicit links first; otherwise entries in the same domain and category (the site's current rule)."""
    item = db.scalar(select(Equipment).where(Equipment.slug == slug).options(selectinload(Equipment.links).selectinload(EntryLink.target)))
    if not item:
        raise HTTPException(404, f"No equipment with slug '{slug}'")
    targets = [l.target for l in item.links if l.kind == "related"] or db.scalars(
        select(Equipment).where(Equipment.domain == item.domain, Equipment.category == item.category, Equipment.id != item.id)
        .order_by(Equipment.year).limit(6)).all()
    return [OperatedItem(slug=t.slug, name=t.name, domain=t.domain, category=t.category, year=t.year, image=t.image, role="related") for t in targets]


@app.get("/api/countries", response_model=list[CountryCount], response_model_by_alias=True)
def list_countries(db: Session = Depends(get_db)):
    """Library entries per country-of-origin display text (unchanged from v1)."""
    rows = db.execute(select(Equipment.country, func.count()).group_by(Equipment.country)
                      .order_by(desc(func.count()), Equipment.country)).all()
    return [CountryCount(country=c, count=n) for c, n in rows]


@app.get("/api/countries/{iso3}", response_model=CountryOut, response_model_by_alias=True)
def get_country(iso3: str, db: Session = Depends(get_db)):
    c = db.get(Country, iso3.upper())
    if not c:
        raise HTTPException(404, f"No country '{iso3}'")
    p = db.scalar(select(CountryProfile).where(CountryProfile.iso3 == c.iso3).options(selectinload(CountryProfile.sources)))
    profile = None
    if p:
        profile = {f: getattr(p, f) for f in ("overview", "air", "naval", "land", "systems", "history", "inventory",
                                              "branches", "founded", "industry", "alliances", "last_verified")}
        profile["sources"] = [{"label": s.label, "url": s.url, "read": s.read_on} for s in p.sources]
    operates = db.scalar(select(func.count(func.distinct(Operator.equipment_id))).where(Operator.iso3 == c.iso3)) or 0
    designed = db.scalar(select(func.count()).select_from(EquipmentCountry).where(EquipmentCountry.iso3 == c.iso3)) or 0
    return CountryOut(iso3=c.iso3, iso2=c.iso2, slug=c.slug, name=c.name, region=c.region, profile=profile, operates=operates, designed=designed)


@app.get("/api/countries/{iso3}/operates", response_model=list[OperatedItem], response_model_by_alias=True)
def country_operates(iso3: str, db: Session = Depends(get_db)):
    """What this country operates — computed from operators rows, never typed twice."""
    rows = db.execute(select(Equipment, Operator).join(Operator, Operator.equipment_id == Equipment.id)
                      .where(Operator.iso3 == iso3.upper()).order_by(Equipment.domain, Equipment.year)).all()
    return [OperatedItem(slug=e.slug, name=e.name, domain=e.domain, category=e.category, year=e.year, image=e.image,
                         role=o.role, service=o.service, years=o.years) for e, o in rows]


@app.get("/api/domains", response_model=list[DomainSummary], response_model_by_alias=True)
def list_domains(db: Session = Depends(get_db)):
    rows = db.execute(select(Equipment.domain, Equipment.category, func.count())
                      .group_by(Equipment.domain, Equipment.category)
                      .order_by(Equipment.domain, Equipment.category)).all()
    by_domain: dict[str, list[CategoryCount]] = {}
    for dom, cat, n in rows:
        by_domain.setdefault(dom, []).append(CategoryCount(category=cat, count=n))
    return [DomainSummary(domain=d, count=sum(c.count for c in cats), categories=cats) for d, cats in by_domain.items()]


# ───────────────────────────── history and reference ─────────────────────────────

@app.get("/api/history/eras", response_model=list[EraOut], response_model_by_alias=True)
def eras(db: Session = Depends(get_db)):
    rows = db.scalars(select(Era).options(selectinload(Era.events)).order_by(Era.position)).all()
    return [EraOut(id=e.id, index=e.index_label, name=e.name, span=e.span, image=e.image, image_alt=e.image_alt, summary=e.summary,
                   events=[{"date": v.date_text, "title": v.title, "text": v.text, "countries": v.countries, "links": v.links} for v in e.events])
            for e in rows]


@app.get("/api/glossary", response_model=list[GlossaryOut], response_model_by_alias=True)
def glossary(db: Session = Depends(get_db)):
    return [GlossaryOut(slug=g.slug, term=g.term, aliases=g.aliases, group=g.grp, short=g.short,
                        source={"label": g.source_label, "url": g.source_url})
            for g in db.scalars(select(GlossaryTerm).order_by(GlossaryTerm.term))]


@app.get("/api/treaties", response_model=list[TreatyOut], response_model_by_alias=True)
def treaties(db: Session = Depends(get_db)):
    return [TreatyOut(slug=t.slug, name=t.name, short=t.short, group=t.grp, signed=t.signed, signed_year=t.signed_year,
                      in_force=t.in_force, end_year=t.end_year, status=t.status, status_note=t.status_note, parties=t.parties,
                      what=t.what, source={"label": t.source_label, "url": t.source_url})
            for t in db.scalars(select(Treaty).order_by(Treaty.signed_year))]


# ───────────────────────────── WRITE (admin only) ─────────────────────────────
# One-off edits. The JSON files in backend/data stay the source of truth: copy any change made here into them.

def _apply(item: Equipment, data: EquipmentIn) -> None:
    for field in ("slug", "name", "domain", "category", "country", "manufacturer", "year",
                  "milestone", "image", "summary", "significance", "facts"):
        setattr(item, field, getattr(data, field))
    item.specs = [Spec(position=i, label=s.label, value=s.value, estimate=s.estimate, refs=s.refs, as_of=s.as_of, note=s.note)
                  for i, s in enumerate(data.specs)]
    item.sources = [Source(position=i, label=s.label, url=s.url, read_on=s.read_on, kind=s.kind) for i, s in enumerate(data.sources)]


@app.post("/api/equipment", response_model=EquipmentOut, status_code=201, dependencies=[Depends(require_admin)], response_model_by_alias=True)
def create_equipment(data: EquipmentIn, db: Session = Depends(get_db)):
    if db.scalar(select(Equipment.id).where(Equipment.slug == data.slug)):
        raise HTTPException(409, f"Slug '{data.slug}' already exists")
    item = Equipment()
    _apply(item, data)
    db.add(item)
    db.commit()
    return get_equipment(item.slug, db)


@app.put("/api/equipment/{slug}", response_model=EquipmentOut, dependencies=[Depends(require_admin)], response_model_by_alias=True)
def replace_equipment(slug: str, data: EquipmentIn, db: Session = Depends(get_db)):
    item = db.scalar(select(Equipment).where(Equipment.slug == slug))
    if not item:
        raise HTTPException(404, f"No equipment with slug '{slug}'")
    if data.slug != slug and db.scalar(select(Equipment.id).where(Equipment.slug == data.slug)):
        raise HTTPException(409, f"Slug '{data.slug}' already exists")
    _apply(item, data)
    db.commit()
    return get_equipment(item.slug, db)


@app.delete("/api/equipment/{slug}", status_code=204, dependencies=[Depends(require_admin)])
def delete_equipment(slug: str, db: Session = Depends(get_db)):
    item = db.scalar(select(Equipment).where(Equipment.slug == slug))
    if not item:
        raise HTTPException(404, f"No equipment with slug '{slug}'")
    db.delete(item)
    db.commit()

"""WARFRONT API (FastAPI).

Run locally:   uvicorn app.main:app --reload
API docs:      http://127.0.0.1:8000/docs   (interactive, generated automatically)
"""
import os
import secrets
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import asc, desc, func, or_, select
from sqlalchemy.orm import Session, selectinload

from .database import Base, engine, get_db
from .models import Equipment, Source, Spec
from .schemas import (
    CategoryCount,
    CountryCount,
    DomainSummary,
    EquipmentIn,
    EquipmentOut,
    EquipmentPage,
)

@asynccontextmanager
async def lifespan(_: FastAPI):
    # Creates tables if they don't exist yet (safe to run every start).
    Base.metadata.create_all(engine)
    yield


app = FastAPI(lifespan=lifespan, title="WARFRONT API", version="1.0.0",
              description="Open-data military technology library. Figures carry sources; nothing is real-time.")

# Which websites may call this API from a browser (CORS).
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


# ───────────────────────────── READ ─────────────────────────────

SORTS = {"year": Equipment.year, "name": Equipment.name, "country": Equipment.country}


@app.get("/api/equipment", response_model=EquipmentPage)
def list_equipment(
    domain: str | None = Query(None, description="air | naval | land | systems"),
    country: str | None = None,
    category: str | None = None,
    manufacturer: str | None = None,
    q: str | None = Query(None, description="search in name, summary, country, manufacturer"),
    year_from: int | None = None,
    year_to: int | None = None,
    sort: str = Query("year", pattern="^(year|name|country)$"),
    order: str = Query("asc", pattern="^(asc|desc)$"),
    limit: int = Query(50, ge=1, le=200),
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
    stmt = (stmt.order_by(direction(SORTS[sort]), Equipment.slug)
            .options(selectinload(Equipment.specs), selectinload(Equipment.sources))
            .limit(limit).offset(offset))
    items = db.scalars(stmt).all()
    return EquipmentPage(total=total or 0, limit=limit, offset=offset, items=items)


@app.get("/api/equipment/{slug}", response_model=EquipmentOut)
def get_equipment(slug: str, db: Session = Depends(get_db)):
    item = db.scalar(select(Equipment).where(Equipment.slug == slug)
                     .options(selectinload(Equipment.specs), selectinload(Equipment.sources)))
    if not item:
        raise HTTPException(404, f"No equipment with slug '{slug}'")
    return item


@app.get("/api/countries", response_model=list[CountryCount])
def list_countries(db: Session = Depends(get_db)):
    rows = db.execute(select(Equipment.country, func.count()).group_by(Equipment.country)
                      .order_by(desc(func.count()), Equipment.country)).all()
    return [CountryCount(country=c, count=n) for c, n in rows]


@app.get("/api/domains", response_model=list[DomainSummary])
def list_domains(db: Session = Depends(get_db)):
    rows = db.execute(select(Equipment.domain, Equipment.category, func.count())
                      .group_by(Equipment.domain, Equipment.category)
                      .order_by(Equipment.domain, Equipment.category)).all()
    by_domain: dict[str, list[CategoryCount]] = {}
    for dom, cat, n in rows:
        by_domain.setdefault(dom, []).append(CategoryCount(category=cat, count=n))
    return [DomainSummary(domain=d, count=sum(c.count for c in cats), categories=cats)
            for d, cats in by_domain.items()]


# ───────────────────────────── WRITE (admin only) ─────────────────────────────

def _apply(item: Equipment, data: EquipmentIn) -> None:
    for field in ("slug", "name", "domain", "category", "country", "manufacturer", "year",
                  "milestone", "image", "summary", "significance", "facts"):
        setattr(item, field, getattr(data, field))
    item.specs = [Spec(position=i, label=s.label, value=s.value, estimate=s.estimate) for i, s in enumerate(data.specs)]
    item.sources = [Source(position=i, label=s.label, url=s.url) for i, s in enumerate(data.sources)]


@app.post("/api/equipment", response_model=EquipmentOut, status_code=201, dependencies=[Depends(require_admin)])
def create_equipment(data: EquipmentIn, db: Session = Depends(get_db)):
    if db.scalar(select(Equipment.id).where(Equipment.slug == data.slug)):
        raise HTTPException(409, f"Slug '{data.slug}' already exists")
    item = Equipment()
    _apply(item, data)
    db.add(item)
    db.commit()
    return item


@app.put("/api/equipment/{slug}", response_model=EquipmentOut, dependencies=[Depends(require_admin)])
def replace_equipment(slug: str, data: EquipmentIn, db: Session = Depends(get_db)):
    item = db.scalar(select(Equipment).where(Equipment.slug == slug))
    if not item:
        raise HTTPException(404, f"No equipment with slug '{slug}'")
    if data.slug != slug and db.scalar(select(Equipment.id).where(Equipment.slug == data.slug)):
        raise HTTPException(409, f"Slug '{data.slug}' already exists")
    _apply(item, data)
    db.commit()
    return item


@app.delete("/api/equipment/{slug}", status_code=204, dependencies=[Depends(require_admin)])
def delete_equipment(slug: str, db: Session = Depends(get_db)):
    item = db.scalar(select(Equipment).where(Equipment.slug == slug))
    if not item:
        raise HTTPException(404, f"No equipment with slug '{slug}'")
    db.delete(item)
    db.commit()

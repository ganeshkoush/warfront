"""Database tables (SQLAlchemy models).

HOW TO READ THIS (for learning): each class is one table; each `mapped_column` is one column; a `relationship`
lets Python follow a link between tables. "1 ──< many" means one row on the left owns many rows on the right.

    countries  1 ──< operators >── 1  equipment          (what each country operates: query operators by iso3)
    equipment  1 ──< specs, sources, quantities, variants, milestones, combat_history, ships, images
    equipment  >──< equipment   via entry_links          (related entries, platforms a weapon is used on)

Lists of things (operators, variants, …) are child tables with a `position` column so their order is kept.
Every column added after the first version is nullable, so old rows stay valid.

Example: the F-16 row has operators rows such as (iso3="USA", role="primary", service="US Air Force").
"""
from sqlalchemy import JSON, Boolean, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base

FK_EQ = "equipment.id"


class Country(Base):
    __tablename__ = "countries"

    iso3: Mapped[str] = mapped_column(String(3), primary_key=True)
    iso2: Mapped[str | None] = mapped_column(String(2))
    slug: Mapped[str] = mapped_column(String(120), unique=True)
    name: Mapped[str] = mapped_column(String(200))
    region: Mapped[str | None] = mapped_column(String(60))


class Equipment(Base):
    __tablename__ = "equipment"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(200), index=True)
    domain: Mapped[str] = mapped_column(String(20), index=True)      # air | naval | land | systems
    category: Mapped[str] = mapped_column(String(80), index=True)    # display category: Fighter, Destroyer, MBT …
    country: Mapped[str] = mapped_column(String(120), index=True)    # display text: "Pakistan / China"
    manufacturer: Mapped[str | None] = mapped_column(String(200))
    year: Mapped[int] = mapped_column(Integer, index=True)
    milestone: Mapped[str] = mapped_column(String(200))
    image: Mapped[str] = mapped_column(String(80))                   # primary image key (images.generated.json)
    summary: Mapped[str] = mapped_column(Text)
    significance: Mapped[str] = mapped_column(Text)
    facts: Mapped[list | None] = mapped_column(JSON)                 # list of strings

    # ── added in migration 0002 (all optional) ──
    designation: Mapped[str | None] = mapped_column(String(80))
    nickname: Mapped[str | None] = mapped_column(String(80))
    subcategory: Mapped[str | None] = mapped_column(String(40), index=True)   # fixed vocabulary: fighter, destroyer, MBT …
    status: Mapped[str | None] = mapped_column(String(20), index=True)        # prototype | in-production | in-service | retired | cancelled | museum
    generation: Mapped[str | None] = mapped_column(String(10))
    designer: Mapped[str | None] = mapped_column(String(200))
    family: Mapped[str | None] = mapped_column(String(40))                    # weapon-system family
    role: Mapped[str | None] = mapped_column(String(300))
    first_flight: Mapped[str | None] = mapped_column(String(40))
    entered_service: Mapped[str | None] = mapped_column(String(40))
    retired: Mapped[str | None] = mapped_column(String(40))
    last_verified: Mapped[str | None] = mapped_column(String(20))
    description: Mapped[list | None] = mapped_column(JSON)          # paragraphs, own words
    armament_types: Mapped[list | None] = mapped_column(JSON)       # calibres and weapon FAMILY names only
    avionics: Mapped[list | None] = mapped_column(JSON)
    sensors: Mapped[list | None] = mapped_column(JSON)              # public names only
    builders: Mapped[list | None] = mapped_column(JSON)
    treaty_context: Mapped[list | None] = mapped_column(JSON)       # treaty slugs → /treaties
    # ── added in migration 0003 ──
    operators_note: Mapped[str | None] = mapped_column(Text)        # how the operator list was compiled, its limits

    specs: Mapped[list["Spec"]] = relationship(back_populates="equipment", cascade="all, delete-orphan", order_by="Spec.position")
    sources: Mapped[list["Source"]] = relationship(back_populates="equipment", cascade="all, delete-orphan", order_by="Source.position")
    quantities: Mapped[list["Quantity"]] = relationship(cascade="all, delete-orphan", order_by="Quantity.id")
    countries: Mapped[list["EquipmentCountry"]] = relationship(cascade="all, delete-orphan")
    operators: Mapped[list["Operator"]] = relationship(back_populates="equipment", cascade="all, delete-orphan", order_by="Operator.position")
    variants: Mapped[list["Variant"]] = relationship(cascade="all, delete-orphan", order_by="Variant.position")
    milestones: Mapped[list["Milestone"]] = relationship(cascade="all, delete-orphan", order_by="Milestone.position")
    combat_history: Mapped[list["CombatUse"]] = relationship(cascade="all, delete-orphan", order_by="CombatUse.position")
    ships: Mapped[list["Ship"]] = relationship(cascade="all, delete-orphan", order_by="Ship.position")
    images: Mapped[list["Image"]] = relationship(cascade="all, delete-orphan", order_by="Image.position")
    links: Mapped[list["EntryLink"]] = relationship(foreign_keys="EntryLink.from_id", cascade="all, delete-orphan")


class Spec(Base):
    __tablename__ = "specs"

    id: Mapped[int] = mapped_column(primary_key=True)
    equipment_id: Mapped[int] = mapped_column(ForeignKey(FK_EQ, ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0)
    label: Mapped[str] = mapped_column(String(80))
    value: Mapped[str] = mapped_column(String(300))
    estimate: Mapped[bool] = mapped_column(Boolean, default=False)
    refs: Mapped[list | None] = mapped_column(JSON)                  # positions of supporting sources
    as_of: Mapped[str | None] = mapped_column(String(20))
    note: Mapped[str | None] = mapped_column(String(300))

    equipment: Mapped[Equipment] = relationship(back_populates="specs")


class Source(Base):
    __tablename__ = "sources"

    id: Mapped[int] = mapped_column(primary_key=True)
    equipment_id: Mapped[int] = mapped_column(ForeignKey(FK_EQ, ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0)
    label: Mapped[str] = mapped_column(String(300))
    url: Mapped[str] = mapped_column(String(600))
    read_on: Mapped[str | None] = mapped_column(String(20))          # "1 Dec 2026"
    kind: Mapped[str | None] = mapped_column(String(20))             # official | reference | museum | wikipedia | news

    equipment: Mapped[Equipment] = relationship(back_populates="sources")


class EquipmentCountry(Base):
    """Countries of origin and co-developers, as ISO3 codes (the display text stays in equipment.country)."""

    __tablename__ = "equipment_countries"

    equipment_id: Mapped[int] = mapped_column(ForeignKey(FK_EQ, ondelete="CASCADE"), primary_key=True)
    iso3: Mapped[str] = mapped_column(ForeignKey("countries.iso3"), primary_key=True)
    role: Mapped[str] = mapped_column(String(15), primary_key=True)  # origin | co-developer


class Quantity(Base):
    """A number that is only true at a date: number built, number planned, unit cost."""

    __tablename__ = "quantities"

    id: Mapped[int] = mapped_column(primary_key=True)
    equipment_id: Mapped[int] = mapped_column(ForeignKey(FK_EQ, ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(20))                    # number_built | number_planned | unit_cost
    value: Mapped[str] = mapped_column(String(60))                   # "4,604", "c. 200", "US$63 million"
    as_of: Mapped[str] = mapped_column(String(20))
    source_ref: Mapped[int | None] = mapped_column(Integer)          # position in sources
    estimate: Mapped[bool] = mapped_column(Boolean, default=False)
    label: Mapped[str | None] = mapped_column(String(40))            # e.g. "flyaway"


class Operator(Base):
    __tablename__ = "operators"
    __table_args__ = (UniqueConstraint("equipment_id", "iso3", "service", name="uq_operator_once"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    equipment_id: Mapped[int] = mapped_column(ForeignKey(FK_EQ, ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0)
    iso3: Mapped[str] = mapped_column(ForeignKey("countries.iso3"), index=True)
    service: Mapped[str | None] = mapped_column(String(200))
    role: Mapped[str] = mapped_column(String(10))                    # primary | operator | former
    years: Mapped[str | None] = mapped_column(String(40))
    ordered_value: Mapped[str | None] = mapped_column(String(40))
    ordered_as_of: Mapped[str | None] = mapped_column(String(20))
    ordered_ref: Mapped[int | None] = mapped_column(Integer)
    in_service_value: Mapped[str | None] = mapped_column(String(40))
    in_service_as_of: Mapped[str | None] = mapped_column(String(20))
    in_service_ref: Mapped[int | None] = mapped_column(Integer)
    in_service_estimate: Mapped[bool | None] = mapped_column(Boolean)
    notes: Mapped[str | None] = mapped_column(String(300))

    equipment: Mapped[Equipment] = relationship(back_populates="operators")


class Variant(Base):
    __tablename__ = "variants"

    id: Mapped[int] = mapped_column(primary_key=True)
    equipment_id: Mapped[int] = mapped_column(ForeignKey(FK_EQ, ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0)
    name: Mapped[str] = mapped_column(String(120))
    years: Mapped[str | None] = mapped_column(String(40))
    note: Mapped[str] = mapped_column(Text)
    iso3: Mapped[str | None] = mapped_column(ForeignKey("countries.iso3"))


class Milestone(Base):
    __tablename__ = "milestones"

    id: Mapped[int] = mapped_column(primary_key=True)
    equipment_id: Mapped[int] = mapped_column(ForeignKey(FK_EQ, ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0)
    date_text: Mapped[str] = mapped_column(String(40))               # "2 Feb 1974"
    text: Mapped[str] = mapped_column(Text)


class CombatUse(Base):
    __tablename__ = "combat_history"

    id: Mapped[int] = mapped_column(primary_key=True)
    equipment_id: Mapped[int] = mapped_column(ForeignKey(FK_EQ, ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0)
    conflict: Mapped[str] = mapped_column(String(200))
    years: Mapped[str] = mapped_column(String(40))
    summary: Mapped[str] = mapped_column(Text)
    refs: Mapped[list | None] = mapped_column(JSON)


class Ship(Base):
    """A ship in a naval class. Never positions or deployments — homeport region at most."""

    __tablename__ = "ships"

    id: Mapped[int] = mapped_column(primary_key=True)
    equipment_id: Mapped[int] = mapped_column(ForeignKey(FK_EQ, ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0)
    name: Mapped[str] = mapped_column(String(120))
    pennant: Mapped[str | None] = mapped_column(String(20))
    flight: Mapped[str | None] = mapped_column(String(40))
    is_lead: Mapped[bool] = mapped_column(Boolean, default=False)
    laid_down: Mapped[str | None] = mapped_column(String(40))
    launched: Mapped[str | None] = mapped_column(String(40))
    commissioned: Mapped[str | None] = mapped_column(String(40))
    fate: Mapped[str | None] = mapped_column(String(20))             # building | active | reserve | decommissioned | lost | museum
    homeport_region: Mapped[str | None] = mapped_column(String(120))
    note: Mapped[str | None] = mapped_column(String(300))


class EntryLink(Base):
    __tablename__ = "entry_links"

    from_id: Mapped[int] = mapped_column(ForeignKey(FK_EQ, ondelete="CASCADE"), primary_key=True)
    to_id: Mapped[int] = mapped_column(ForeignKey(FK_EQ, ondelete="CASCADE"), primary_key=True)
    kind: Mapped[str] = mapped_column(String(10), primary_key=True)  # related | platform

    target: Mapped[Equipment] = relationship(foreign_keys=[to_id])


class Image(Base):
    """One picture of an entry. The files are self-hosted WebP plates in public/plates/."""

    __tablename__ = "images"

    id: Mapped[int] = mapped_column(primary_key=True)
    equipment_id: Mapped[int] = mapped_column(ForeignKey(FK_EQ, ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0)
    is_primary: Mapped[bool] = mapped_column(Boolean, default=False)
    key: Mapped[str] = mapped_column(String(80))                     # id in src/data/images.generated.json
    local_base: Mapped[str | None] = mapped_column(String(120))
    widths: Mapped[list | None] = mapped_column(JSON)
    width: Mapped[int | None] = mapped_column(Integer)
    height: Mapped[int | None] = mapped_column(Integer)
    author: Mapped[str | None] = mapped_column(String(200))
    licence: Mapped[str | None] = mapped_column(String(80))
    licence_url: Mapped[str | None] = mapped_column(String(300))
    source_page: Mapped[str | None] = mapped_column(String(600))
    original_file_url: Mapped[str | None] = mapped_column(String(600))
    title: Mapped[str | None] = mapped_column(String(300))
    alt_text: Mapped[str | None] = mapped_column(String(300))
    credit_line: Mapped[str | None] = mapped_column(String(300))
    date_read: Mapped[str | None] = mapped_column(String(20))
    match_note: Mapped[str | None] = mapped_column(String(300))      # how the match was verified


# ───────────────────────────── countries, history, reference ─────────────────────────────


class CountryProfile(Base):
    __tablename__ = "country_profiles"

    iso3: Mapped[str] = mapped_column(ForeignKey("countries.iso3"), primary_key=True)
    overview: Mapped[str | None] = mapped_column(Text)
    air: Mapped[str | None] = mapped_column(Text)
    naval: Mapped[str | None] = mapped_column(Text)
    land: Mapped[str | None] = mapped_column(Text)
    systems: Mapped[str | None] = mapped_column(Text)
    history: Mapped[str | None] = mapped_column(Text)
    inventory: Mapped[list | None] = mapped_column(JSON)             # existing qualitative list ("Fighter aircraft", …)
    branches: Mapped[list | None] = mapped_column(JSON)
    founded: Mapped[list | None] = mapped_column(JSON)
    industry: Mapped[list | None] = mapped_column(JSON)
    alliances: Mapped[list | None] = mapped_column(JSON)
    last_verified: Mapped[str | None] = mapped_column(String(20))

    sources: Mapped[list["ProfileSource"]] = relationship(cascade="all, delete-orphan", order_by="ProfileSource.position")


class ProfileSource(Base):
    __tablename__ = "profile_sources"

    id: Mapped[int] = mapped_column(primary_key=True)
    iso3: Mapped[str] = mapped_column(ForeignKey("country_profiles.iso3", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0)
    label: Mapped[str] = mapped_column(String(300))
    url: Mapped[str] = mapped_column(String(600))
    read_on: Mapped[str | None] = mapped_column(String(20))
    kind: Mapped[str | None] = mapped_column(String(20))


class ArmsTransfer(Base):
    __tablename__ = "arms_transfers"

    id: Mapped[int] = mapped_column(primary_key=True)
    iso3: Mapped[str] = mapped_column(ForeignKey("countries.iso3"), index=True)
    direction: Mapped[str] = mapped_column(String(6))                # import | export
    partner_iso3: Mapped[str | None] = mapped_column(ForeignKey("countries.iso3"))
    what: Mapped[str] = mapped_column(String(300))
    years: Mapped[str] = mapped_column(String(40))
    source_label: Mapped[str] = mapped_column(String(300))
    source_url: Mapped[str] = mapped_column(String(600))


class InventorySnapshot(Base):
    """Dated, sourced quantities per country. Stays EMPTY unless the counts wording is approved."""

    __tablename__ = "inventory_snapshots"

    id: Mapped[int] = mapped_column(primary_key=True)
    iso3: Mapped[str] = mapped_column(ForeignKey("countries.iso3"), index=True)
    domain: Mapped[str] = mapped_column(String(20))
    type_text: Mapped[str] = mapped_column(String(200))
    quantity: Mapped[str] = mapped_column(String(40))
    as_of: Mapped[str] = mapped_column(String(20))
    source_label: Mapped[str] = mapped_column(String(300))
    source_url: Mapped[str] = mapped_column(String(600))
    estimate: Mapped[bool] = mapped_column(Boolean, default=True)
    linked_slug: Mapped[str | None] = mapped_column(String(120))


class Era(Base):
    __tablename__ = "eras"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    position: Mapped[int] = mapped_column(Integer, default=0)
    index_label: Mapped[str | None] = mapped_column(String(10))
    name: Mapped[str] = mapped_column(String(200))
    span: Mapped[str] = mapped_column(String(80))
    image: Mapped[str | None] = mapped_column(String(80))
    image_alt: Mapped[str | None] = mapped_column(String(300))
    summary: Mapped[str] = mapped_column(Text)

    events: Mapped[list["Event"]] = relationship(cascade="all, delete-orphan", order_by="Event.position")


class Event(Base):
    __tablename__ = "events"

    id: Mapped[int] = mapped_column(primary_key=True)
    era_id: Mapped[str] = mapped_column(ForeignKey("eras.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0)
    date_text: Mapped[str] = mapped_column(String(60))
    title: Mapped[str] = mapped_column(String(300))
    text: Mapped[str] = mapped_column(Text)
    countries: Mapped[list | None] = mapped_column(JSON)             # ISO3 codes
    links: Mapped[list | None] = mapped_column(JSON)                 # equipment slugs
    sources: Mapped[list | None] = mapped_column(JSON)               # [{label, url, read}]


class War(Base):
    __tablename__ = "wars"

    slug: Mapped[str] = mapped_column(String(120), primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    dates: Mapped[str] = mapped_column(String(80))
    region: Mapped[str | None] = mapped_column(String(120))
    causes: Mapped[str | None] = mapped_column(Text)
    outcome: Mapped[str | None] = mapped_column(Text)
    casualties_range: Mapped[str | None] = mapped_column(String(200))
    casualties_source: Mapped[str | None] = mapped_column(String(600))
    legacy: Mapped[str | None] = mapped_column(Text)
    interpretation: Mapped[str | None] = mapped_column(Text)         # "editorial analysis, not established fact"
    belligerents: Mapped[list | None] = mapped_column(JSON)          # [{iso3, side}]
    battles: Mapped[list | None] = mapped_column(JSON)               # [{name, date, summary}]
    systems: Mapped[list | None] = mapped_column(JSON)               # [{side, slug?, type}]
    treaties: Mapped[list | None] = mapped_column(JSON)
    sources: Mapped[list | None] = mapped_column(JSON)


class GlossaryTerm(Base):
    __tablename__ = "glossary_terms"

    slug: Mapped[str] = mapped_column(String(80), primary_key=True)
    term: Mapped[str] = mapped_column(String(120))
    aliases: Mapped[list | None] = mapped_column(JSON)
    grp: Mapped[str] = mapped_column(String(30))
    short: Mapped[str] = mapped_column(Text)
    source_label: Mapped[str] = mapped_column(String(300))
    source_url: Mapped[str] = mapped_column(String(600))


class Treaty(Base):
    __tablename__ = "treaties"

    slug: Mapped[str] = mapped_column(String(40), primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    short: Mapped[str] = mapped_column(String(40))
    grp: Mapped[str] = mapped_column(String(40))
    signed: Mapped[str] = mapped_column(String(40))
    signed_year: Mapped[int] = mapped_column(Integer)
    in_force: Mapped[str | None] = mapped_column(String(40))
    end_year: Mapped[int | None] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(20))
    status_note: Mapped[str] = mapped_column(Text)
    parties: Mapped[str] = mapped_column(String(200))
    what: Mapped[str] = mapped_column(Text)
    source_label: Mapped[str] = mapped_column(String(300))
    source_url: Mapped[str] = mapped_column(String(600))

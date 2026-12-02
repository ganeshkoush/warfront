"""Pydantic schemas: the exact JSON shape the API accepts and returns.

The shapes mirror the Next.js types (src/lib/types.ts), so pages can switch from the TypeScript files to the API
one at a time. Python uses snake_case names; the JSON uses camelCase like TypeScript — `alias_generator=to_camel`
does the translation. Example: the Python field `entered_service` is sent as `"enteredService"`.
"""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

Domain = Literal["air", "naval", "land", "systems"]


class Out(BaseModel):
    """Base for every response: read from database rows, write camelCase JSON."""
    model_config = ConfigDict(from_attributes=True, alias_generator=to_camel, populate_by_name=True)


class SpecOut(Out):
    label: str
    value: str
    estimate: bool = False
    refs: list[int] | None = None
    as_of: str | None = None
    note: str | None = None


class SourceOut(Out):
    label: str
    url: str
    read_on: str | None = Field(default=None, serialization_alias="read")
    kind: str | None = None


class Dated(Out):
    value: str
    as_of: str
    ref: int | None = None
    estimate: bool = False


class QuantityOut(Out):
    kind: str
    value: str
    as_of: str
    source_ref: int | None = None
    estimate: bool = False
    label: str | None = None


class OperatorOut(Out):
    iso3: str
    country: str | None = None       # country name, for display
    slug: str | None = None          # /countries/<slug>
    service: str | None = None
    role: str
    years: str | None = None
    ordered: Dated | None = None
    in_service: Dated | None = None
    notes: str | None = None


class VariantOut(Out):
    name: str
    years: str | None = None
    note: str
    iso3: str | None = None


class MilestoneOut(Out):
    date: str
    text: str


class CombatOut(Out):
    conflict: str
    years: str
    summary: str
    refs: list[int] | None = None


class ShipOut(Out):
    name: str
    pennant: str | None = None
    flight: str | None = None
    is_lead: bool = False
    laid_down: str | None = None
    launched: str | None = None
    commissioned: str | None = None
    fate: str | None = None
    homeport_region: str | None = None
    note: str | None = None


class ImageOut(Out):
    """Same fields as the site's ImageAsset (src, credit, license, page, local) plus alt text and gallery position."""
    key: str
    is_primary: bool
    alt: str | None = None
    credit: str | None = None
    license: str | None = None
    license_url: str | None = None
    page: str | None = None
    file: str | None = None
    title: str | None = None
    credit_line: str | None = None
    local: dict | None = None        # {base, widths, w, h} — files in public/plates/


class LinkOut(Out):
    slug: str
    name: str
    domain: Domain
    kind: str


class EquipmentOut(Out):
    slug: str
    name: str
    domain: Domain
    category: str
    country: str
    manufacturer: str | None = None
    year: int
    milestone: str
    image: str
    summary: str
    significance: str
    specs: list[SpecOut]
    facts: list[str] | None = None
    sources: list[SourceOut]
    designation: str | None = None
    nickname: str | None = None
    subcategory: str | None = None
    status: str | None = None
    generation: str | None = None
    designer: str | None = None
    family: str | None = None
    role: str | None = None
    first_flight: str | None = None
    entered_service: str | None = None
    retired: str | None = None
    last_verified: str | None = None
    description: list[str] | None = None
    armament_types: list[str] | None = None
    avionics: list[str] | None = None
    sensors: list[str] | None = None
    builders: list[str] | None = None
    treaty_context: list[str] | None = None
    operators_note: str | None = None
    origin: list[str] = []
    co_developers: list[str] = []
    quantities: list[QuantityOut] = []
    operators: list[OperatorOut] = []
    variants: list[VariantOut] = []
    milestones: list[MilestoneOut] = []
    combat_history: list[CombatOut] = []
    ships: list[ShipOut] = []
    images: list[ImageOut] = []
    links: list[LinkOut] = []


class EquipmentIn(BaseModel):
    """What an admin sends to create/replace an entry (core fields; extended data is edited in the JSON files)."""
    slug: str = Field(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$", max_length=120)
    name: str = Field(min_length=1, max_length=200)
    domain: Domain
    category: str = Field(min_length=1, max_length=80)
    country: str = Field(min_length=1, max_length=120)
    manufacturer: str | None = None
    year: int = Field(ge=-3000, le=2100)
    milestone: str
    image: str
    summary: str
    significance: str
    specs: list[SpecOut] = []
    facts: list[str] | None = None
    sources: list[SourceOut] = Field(min_length=1)   # every entry must cite at least one source


class EquipmentPage(Out):
    total: int
    limit: int
    offset: int
    items: list[EquipmentOut]


class CountryCount(Out):
    country: str
    count: int


class CategoryCount(Out):
    category: str
    count: int


class DomainSummary(Out):
    domain: Domain
    count: int
    categories: list[CategoryCount]


class OperatedItem(Out):
    slug: str
    name: str
    domain: Domain
    category: str
    year: int
    image: str
    role: str
    service: str | None = None
    years: str | None = None


class CountryOut(Out):
    iso3: str
    iso2: str | None = None
    slug: str
    name: str
    region: str | None = None
    profile: dict | None = None
    operates: int = 0
    designed: int = 0


class EraOut(Out):
    id: str
    index: str | None = None
    name: str
    span: str
    image: str | None = None
    image_alt: str | None = None
    summary: str
    events: list[dict]


class GlossaryOut(Out):
    slug: str
    term: str
    aliases: list[str] | None = None
    group: str
    short: str
    source: dict


class TreatyOut(Out):
    slug: str
    name: str
    short: str
    group: str
    signed: str
    signed_year: int
    in_force: str | None = None
    end_year: int | None = None
    status: str
    status_note: str
    parties: str
    what: str
    source: dict

"""Pydantic schemas: the exact JSON shape the API accepts and returns.

The shapes mirror the TechEntry type in the Next.js app (src/lib/types.ts),
so switching the frontend from tech.ts to this API is a small change.
"""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Domain = Literal["air", "naval", "land", "systems"]


class SpecOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    label: str
    value: str
    estimate: bool = False


class SourceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    label: str
    url: str


class EquipmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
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


class EquipmentIn(BaseModel):
    """What an admin sends to create/replace an entry."""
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


class EquipmentPage(BaseModel):
    total: int
    limit: int
    offset: int
    items: list[EquipmentOut]


class CountryCount(BaseModel):
    country: str
    count: int


class CategoryCount(BaseModel):
    category: str
    count: int


class DomainSummary(BaseModel):
    domain: Domain
    count: int
    categories: list[CategoryCount]

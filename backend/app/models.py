"""Database tables (SQLAlchemy models).

equipment 1 ──< specs      (Crew: 1, Max speed: Mach 1.6, ...)
equipment 1 ──< sources    (where each fact came from)
"""
from sqlalchemy import JSON, Boolean, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


class Equipment(Base):
    __tablename__ = "equipment"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(200), index=True)
    domain: Mapped[str] = mapped_column(String(20), index=True)      # air | naval | land | systems
    category: Mapped[str] = mapped_column(String(80), index=True)    # Fighter, Destroyer, MBT ...
    country: Mapped[str] = mapped_column(String(120), index=True)
    manufacturer: Mapped[str | None] = mapped_column(String(200))
    year: Mapped[int] = mapped_column(Integer, index=True)
    milestone: Mapped[str] = mapped_column(String(200))
    image: Mapped[str] = mapped_column(String(80))
    summary: Mapped[str] = mapped_column(Text)
    significance: Mapped[str] = mapped_column(Text)
    facts: Mapped[list | None] = mapped_column(JSON)                 # list of strings

    specs: Mapped[list["Spec"]] = relationship(
        back_populates="equipment", cascade="all, delete-orphan", order_by="Spec.position"
    )
    sources: Mapped[list["Source"]] = relationship(
        back_populates="equipment", cascade="all, delete-orphan", order_by="Source.position"
    )


class Spec(Base):
    __tablename__ = "specs"

    id: Mapped[int] = mapped_column(primary_key=True)
    equipment_id: Mapped[int] = mapped_column(ForeignKey("equipment.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0)        # keeps the original order
    label: Mapped[str] = mapped_column(String(80))
    value: Mapped[str] = mapped_column(String(300))
    estimate: Mapped[bool] = mapped_column(Boolean, default=False)

    equipment: Mapped[Equipment] = relationship(back_populates="specs")


class Source(Base):
    __tablename__ = "sources"

    id: Mapped[int] = mapped_column(primary_key=True)
    equipment_id: Mapped[int] = mapped_column(ForeignKey("equipment.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0)
    label: Mapped[str] = mapped_column(String(300))
    url: Mapped[str] = mapped_column(String(600))

    equipment: Mapped[Equipment] = relationship(back_populates="sources")

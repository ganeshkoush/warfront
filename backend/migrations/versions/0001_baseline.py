"""baseline: the three original tables (equipment, specs, sources)

A database created before Alembic existed already has these tables. For such a database run
`alembic stamp 0001_baseline` once (records "this is version 1" without changing anything), then `alembic upgrade head`.

Revision ID: 0001_baseline
"""
import sqlalchemy as sa
from alembic import op

revision = "0001_baseline"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "equipment",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("slug", sa.String(120), nullable=False),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("domain", sa.String(20), nullable=False),
        sa.Column("category", sa.String(80), nullable=False),
        sa.Column("country", sa.String(120), nullable=False),
        sa.Column("manufacturer", sa.String(200), nullable=True),
        sa.Column("year", sa.Integer, nullable=False),
        sa.Column("milestone", sa.String(200), nullable=False),
        sa.Column("image", sa.String(80), nullable=False),
        sa.Column("summary", sa.Text, nullable=False),
        sa.Column("significance", sa.Text, nullable=False),
        sa.Column("facts", sa.JSON, nullable=True),
    )
    op.create_index("ix_equipment_slug", "equipment", ["slug"], unique=True)
    for col in ("name", "domain", "category", "country", "year"):
        op.create_index(f"ix_equipment_{col}", "equipment", [col])

    op.create_table(
        "specs",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("equipment_id", sa.Integer, sa.ForeignKey("equipment.id", ondelete="CASCADE"), nullable=False),
        sa.Column("position", sa.Integer, nullable=False),
        sa.Column("label", sa.String(80), nullable=False),
        sa.Column("value", sa.String(300), nullable=False),
        sa.Column("estimate", sa.Boolean, nullable=False),
    )
    op.create_index("ix_specs_equipment_id", "specs", ["equipment_id"])

    op.create_table(
        "sources",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("equipment_id", sa.Integer, sa.ForeignKey("equipment.id", ondelete="CASCADE"), nullable=False),
        sa.Column("position", sa.Integer, nullable=False),
        sa.Column("label", sa.String(300), nullable=False),
        sa.Column("url", sa.String(600), nullable=False),
    )
    op.create_index("ix_sources_equipment_id", "sources", ["equipment_id"])


def downgrade() -> None:
    op.drop_table("sources")
    op.drop_table("specs")
    op.drop_table("equipment")

"""Bring the database to the newest structure with Alembic.

Used by seed.py, the tests and the Render start command, so every database (local SQLite, test, Supabase) is built
by the SAME migration files — never by `create_all()`, which cannot change an existing table.

Example:
    from app.migrate import upgrade_head
    upgrade_head()      # creates the tables on a new database, or applies only the missing migrations
"""
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import inspect

from .database import engine

BACKEND = Path(__file__).resolve().parent.parent


def _config() -> Config:
    cfg = Config(str(BACKEND / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND / "migrations"))
    return cfg


def upgrade_head() -> None:
    cfg = _config()
    tables = set(inspect(engine).get_table_names())
    # A database made before Alembic existed (by the old create_all) has the tables but no version record:
    # mark it as version 0001 first, so 0001 doesn't try to create tables that are already there.
    if "equipment" in tables and "alembic_version" not in tables:
        command.stamp(cfg, "0001_baseline")
    command.upgrade(cfg, "head")


if __name__ == "__main__":
    upgrade_head()
    print("Database is at the newest migration.")

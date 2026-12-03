"""Database connection.

Local development: SQLite file (zero setup).
Production: PostgreSQL (Supabase, or any host) via the DATABASE_URL environment variable.
"""
import os

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker


def _database_url() -> str:
    url = os.environ.get("DATABASE_URL", "sqlite:///./warfront.db")
    # Providers give "postgres://" or "postgresql://"; SQLAlchemy needs the driver name too.
    if url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql+psycopg://", 1)
    elif url.startswith("postgresql://"):
        url = url.replace("postgresql://", "postgresql+psycopg://", 1)
    return url


DATABASE_URL = _database_url()
_is_sqlite = DATABASE_URL.startswith("sqlite")

engine = create_engine(
    DATABASE_URL,
    # SQLite needs this flag when used from several threads (FastAPI does).
    connect_args={"check_same_thread": False} if _is_sqlite else {},
    # Free serverless Postgres sleeps; this re-checks a connection before using it.
    pool_pre_ping=not _is_sqlite,
)

SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_db():
    """FastAPI dependency: one database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

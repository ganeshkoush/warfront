"""The migrations and the models must describe exactly the same database.

HOW IT WORKS: build a fresh database only from the migration files (in a separate Python process, exactly as
`python -m app.migrate` would on Neon), then ask Alembic to compare it with the models — the same check that
`alembic revision --autogenerate` uses. An empty list of differences means they agree. If you change models.py and
forget to write a migration, this test fails and lists what is missing.
"""
import os
import subprocess
import sys
from pathlib import Path

from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from sqlalchemy import create_engine

BACKEND = Path(__file__).resolve().parent.parent


def test_migrations_match_models(tmp_path: Path):
    url = f"sqlite:///{(tmp_path / 'm.db').as_posix()}"
    subprocess.run([sys.executable, "-m", "app.migrate"], cwd=BACKEND, env={**os.environ, "DATABASE_URL": url}, check=True, capture_output=True)

    from app.database import Base
    import app.models  # noqa: F401  (registers every table on Base.metadata)

    eng = create_engine(url)
    with eng.connect() as conn:
        diff = compare_metadata(MigrationContext.configure(conn), Base.metadata)
    eng.dispose()
    assert diff == [], f"models.py and the migrations differ: {diff}"

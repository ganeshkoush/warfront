"""Build and fill the PRODUCTION database (Supabase Postgres) from this computer.

The connection string lives in backend/.env.production (never committed; the root .gitignore covers .env*):

    DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres

Use the Session pooler string from Supabase -> Connect (port 5432). The direct host is IPv6-only and the transaction
pooler (6543) does not suit this driver.

    .venv/Scripts/python tools/remote_db.py            # migrate + upsert the library, then print row counts
    .venv/Scripts/python tools/remote_db.py --check    # only print where it would connect and the row counts

It never prints the password, never resets, and only adds or updates rows (seed.py is an upsert).
"""
import os
import sys
from pathlib import Path
from urllib.parse import urlsplit

BACKEND = Path(__file__).resolve().parent.parent
ENV_FILE = BACKEND / ".env.production"


def load_env() -> None:
    if not ENV_FILE.exists():
        raise SystemExit(f"Missing {ENV_FILE.name}. Create it with one line: DATABASE_URL=<Supabase session pooler string>")
    for line in ENV_FILE.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ[key.strip()] = value.strip().strip('"').strip("'")
    url = os.environ.get("DATABASE_URL", "")
    if not url.startswith(("postgres://", "postgresql://", "postgresql+psycopg://")):
        raise SystemExit("DATABASE_URL in .env.production is not a PostgreSQL URL. Nothing was done.")
    if "[YOUR-PASSWORD]" in url or "<password>" in url:
        raise SystemExit("DATABASE_URL still has the password placeholder in it. Nothing was done.")


def safe_target() -> str:
    u = urlsplit(os.environ["DATABASE_URL"])
    return f"{u.username}@{u.hostname}:{u.port or 5432}{u.path}"


def counts() -> dict[str, int]:
    from sqlalchemy import inspect, text
    from app.database import engine

    with engine.connect() as c:
        names = sorted(inspect(c).get_table_names())
        return {t: c.execute(text(f'SELECT count(*) FROM "{t}"')).scalar_one() for t in names if t != "alembic_version"}


def main() -> None:
    load_env()
    sys.path.insert(0, str(BACKEND))
    os.chdir(BACKEND)  # seed.py reads paths relative to the backend folder
    print("Target:", safe_target())
    if "--check" not in sys.argv:
        from app.migrate import upgrade_head
        from seed import seed

        upgrade_head()
        print("Migrations applied.")
        seed(reset=False)
        print("Library upserted.")
    for t, n in counts().items():
        print(f"  {t:22} {n}")


if __name__ == "__main__":
    main()

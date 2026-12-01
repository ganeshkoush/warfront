"""Alembic environment: connects to the same database as the app (DATABASE_URL or local SQLite)."""
from logging.config import fileConfig

from alembic import context

from app import models  # noqa: F401  (imports every table so Alembic can compare them)
from app.database import Base, engine

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    """Write SQL to the screen instead of running it (alembic upgrade head --sql)."""
    context.configure(url=str(engine.url), target_metadata=target_metadata, literal_binds=True, render_as_batch=True)
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    with engine.connect() as connection:
        # render_as_batch: SQLite cannot ALTER most things in place, so Alembic copies the table instead.
        context.configure(connection=connection, target_metadata=target_metadata, render_as_batch=True)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()

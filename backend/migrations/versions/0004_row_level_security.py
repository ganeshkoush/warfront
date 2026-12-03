"""row-level security on PostgreSQL

On Supabase every table in the public schema can be reached with the site's public key through the Data API.
Turning on row-level security with no policies closes that door: the public key sees nothing, while the API's own
database user (the table owner) reads and writes as before. On SQLite this migration does nothing; on other
PostgreSQL hosts such as Neon it is harmless.

Any table added by a later migration needs the same line.

Revision ID: 0004_row_level_security
Revises: 0003_operators_note
"""
from alembic import op


revision = '0004_row_level_security'
down_revision = '0003_operators_note'
branch_labels = None
depends_on = None

TABLES = [
    'alembic_version', 'arms_transfers', 'combat_history', 'countries', 'country_profiles', 'entry_links', 'equipment',
    'equipment_countries', 'eras', 'events', 'glossary_terms', 'images', 'inventory_snapshots', 'milestones', 'operators',
    'profile_sources', 'quantities', 'ships', 'sources', 'specs', 'treaties', 'variants', 'wars',
]


def upgrade() -> None:
    if op.get_bind().dialect.name != 'postgresql':
        return
    for t in TABLES:
        op.execute(f'ALTER TABLE "{t}" ENABLE ROW LEVEL SECURITY')


def downgrade() -> None:
    if op.get_bind().dialect.name != 'postgresql':
        return
    for t in TABLES:
        op.execute(f'ALTER TABLE "{t}" DISABLE ROW LEVEL SECURITY')

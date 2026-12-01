# Proposed database schema + Alembic migration — awaiting "go"

Nothing in this file has been applied. It turns the content model (prompt §6) into tables, following the rules:
single values → nullable columns · lists of objects → child tables with `position` · dated quantities → one reusable
shape · operators → linked to a `countries` table · related entries → a link table · images → an `images` table.

## 1. Field map — what exists already, what this adds

| Field (prompt §6) | Database today | `schema-proposal.md` (v1) | This proposal |
|---|---|---|---|
| slug, name, domain, category, country, manufacturer, year, milestone, image, summary, significance, facts | ✅ `equipment` | ✅ | kept unchanged |
| specs: label, value, estimate | ✅ `specs` | ✅ | kept |
| specs: refs, as_of, note | — | ✅ | **new columns** on `specs` |
| sources: label, url | ✅ `sources` | ✅ | kept |
| sources: read, kind | — | ✅ | **new columns** on `sources` |
| designation, nickname, status, last_verified | — | ✅ | **new columns** on `equipment` |
| subcategory (fixed vocabulary), generation, designer, first_flight, entered_service, retired, family (weapon systems), role, description (paragraphs) | — | partly | **new columns** on `equipment` |
| co-developers / country of origin as ISO3 | — | ✅ | **new** `equipment_countries` |
| numberBuilt, numberPlanned, unitCost | — | ✅ (Count) | **new** `quantities` |
| operators[] | — | ✅ | **new** `operators` → `countries` |
| variants[], milestones[], combatHistory[] | — | ✅ | **new** child tables |
| shipList[], leadShip, subclasses/flights | — | shipList only | **new** `ships` (+ `is_lead`, `flight`) |
| armamentTypes[], avionicsHighlights[], sensors, builders[], treatyContext[] | — | armament only | **new** JSON list columns |
| relatedEntries[], platformsUsedOn[] | — | related only | **new** `entry_links` (with `kind`) |
| images[] (primary + gallery, full licence metadata, alt text) | single `image` key | gallery keys only | **new** `images` |
| country force profile | — (TypeScript only) | ✅ | **new** `country_profiles` (+ child tables) |
| history eras / events / wars | — (TypeScript only) | War only | **new** `eras`, `events`, `wars` (+ children) |
| glossary, treaties | — (TypeScript only) | — | **new** `glossary_terms`, `treaties` |

Engine data stays in `specs` (label `Engine` / `Engines`), as on the existing pages, so there is one place for numbers.

## 2. Tables (new ones in bold)

```
countries            iso3 PK · iso2 · slug UNIQUE · name · region            (seeded from src/data/world.generated.json)

equipment            id PK · slug UNIQUE · …existing columns…
                     + designation · nickname · subcategory · status · generation · designer · family · role
                     + first_flight · entered_service · retired            (display dates, "2 Feb 1974")
                     + description JSON (list of paragraphs) · armament_types JSON · avionics JSON
                     + sensors JSON · builders JSON · treaty_context JSON (treaty slugs) · last_verified
specs                + refs JSON (list of source positions) · as_of · note
sources              + read_on · kind (official | reference | museum | wikipedia | news)

**equipment_countries** equipment_id FK · iso3 FK · role (origin | co-developer)         PK(equipment_id, iso3, role)
**quantities**       id · equipment_id FK · kind (number_built | number_planned | unit_cost)
                     · value · as_of · source_ref · estimate · label (e.g. "flyaway")
**operators**        id · equipment_id FK · position · iso3 FK → countries · service · role (primary | operator | former)
                     · years · ordered_value · ordered_as_of · ordered_ref · in_service_value · in_service_as_of
                     · in_service_ref · in_service_estimate · notes            UNIQUE(equipment_id, iso3, service)
**variants**         id · equipment_id FK · position · name · years · note · iso3 FK (nullable)
**milestones**       id · equipment_id FK · position · date_text · sort_date (ISO, for ordering) · text
**combat_history**   id · equipment_id FK · position · conflict · years · summary · refs JSON
**ships**            id · equipment_id FK · position · name · pennant · flight · is_lead · laid_down · launched
                     · commissioned · fate (building | active | reserve | decommissioned | lost | museum)
                     · homeport_region · note                                 (never positions or deployments)
**entry_links**      from_id FK · to_id FK · kind (related | platform)      PK(from_id, to_id, kind)
**images**           id · equipment_id FK · position · is_primary · key (images.generated.json id) · local_base
                     · widths JSON · width · height · author · licence · licence_url · source_page · original_file_url
                     · title · alt_text · credit_line · date_read · match_note (how the match was verified)

**country_profiles** iso3 PK FK · overview · air · naval · land · systems · history · branches JSON · founded JSON
                     · industry JSON · alliances JSON (treaty slugs) · last_verified
**profile_sources**  iso3 FK · position · label · url · read_on · kind
**arms_transfers**   id · iso3 FK · direction (import | export) · partner_iso3 · what · years · source_ref
**inventory_snapshots** id · iso3 FK · domain · type_text · quantity · as_of · source_ref · estimate · linked_slug
                     (created now; **stays empty until you approve the counts wording**)

**eras**             id PK (slug) · position · name · span · image · summary
**events**           id · era_id FK · position · date_text · sort_date · title · text · countries JSON · links JSON (slugs)
**wars**             slug PK · name · dates · region · causes · outcome · casualties_range · casualties_ref
                     · legacy · interpretation (shown in a box: "editorial analysis, not established fact")
**war_belligerents** war FK · iso3 FK · side
**war_battles**      war FK · position · name · date_text · summary
**war_systems**      war FK · side · equipment_id FK (nullable) · type_text
**war_sources**      war FK · position · label · url · read_on

**glossary_terms**   slug PK · term · aliases JSON · grp · short · source_label · source_url
**treaties**         slug PK · name · short · grp · signed · signed_year · in_force · end_year · status · status_note
                     · parties · what · source_label · source_url
```

All new columns are nullable and all new tables start empty, so the 108 existing entries and today's API keep working unchanged.

## 3. Alembic migrations

**What a migration is:** a small, numbered Python file that changes the database structure one step at a time, with an
`upgrade()` (apply) and a `downgrade()` (undo). The database remembers which number it has reached, so running
`alembic upgrade head` on your laptop and on Neon brings both to exactly the same structure without touching data.

- `0001_baseline` — the three existing tables, exactly as `models.py` defines them today. Existing databases are
  *stamped* at 0001 (no changes).
- `0002_content_model` — everything in §2. Excerpt:

```python
"""content model: operators, variants, images, countries, history …"""
from alembic import op
import sqlalchemy as sa

revision = "0002_content_model"
down_revision = "0001_baseline"

def upgrade():
    op.create_table(
        "countries",
        sa.Column("iso3", sa.String(3), primary_key=True),
        sa.Column("iso2", sa.String(2)),
        sa.Column("slug", sa.String(120), unique=True, nullable=False),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("region", sa.String(60)),
    )
    with op.batch_alter_table("equipment") as t:          # batch mode so SQLite can alter tables too
        for name, typ in [("designation", sa.String(80)), ("nickname", sa.String(80)), ("subcategory", sa.String(40)),
                          ("status", sa.String(20)), ("generation", sa.String(10)), ("designer", sa.String(200)),
                          ("family", sa.String(40)), ("role", sa.String(300)), ("first_flight", sa.String(40)),
                          ("entered_service", sa.String(40)), ("retired", sa.String(40)), ("last_verified", sa.String(20))]:
            t.add_column(sa.Column(name, typ, nullable=True))
        for name in ["description", "armament_types", "avionics", "sensors", "builders", "treaty_context"]:
            t.add_column(sa.Column(name, sa.JSON, nullable=True))
    with op.batch_alter_table("specs") as t:
        t.add_column(sa.Column("refs", sa.JSON)); t.add_column(sa.Column("as_of", sa.String(20))); t.add_column(sa.Column("note", sa.String(300)))
    with op.batch_alter_table("sources") as t:
        t.add_column(sa.Column("read_on", sa.String(20))); t.add_column(sa.Column("kind", sa.String(20)))
    op.create_table(
        "operators",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("equipment_id", sa.Integer, sa.ForeignKey("equipment.id", ondelete="CASCADE"), index=True, nullable=False),
        sa.Column("position", sa.Integer, nullable=False, server_default="0"),
        sa.Column("iso3", sa.String(3), sa.ForeignKey("countries.iso3"), index=True, nullable=False),
        sa.Column("service", sa.String(200)),
        sa.Column("role", sa.String(10), nullable=False),          # primary | operator | former
        sa.Column("years", sa.String(40)),
        # … ordered_* / in_service_* / notes as in §2
        sa.UniqueConstraint("equipment_id", "iso3", "service", name="uq_operator_once"),
    )
    # … variants, milestones, combat_history, ships, entry_links, images, quantities, equipment_countries,
    #   country_profiles (+ children), eras, events, wars (+ children), glossary_terms, treaties — same pattern

def downgrade():
    # drops the new tables and columns in reverse order; existing data in equipment/specs/sources is untouched
    ...
```

**Also part of Phase 0 after "go":**
- `main.py` stops calling `Base.metadata.create_all()` on start-up (that would fight Alembic); Render's start command becomes
  `alembic upgrade head && uvicorn …`.
- Root `.gitignore` currently ignores `.env*`, which also hides `backend/.env.example`; add `!.env.example`.
- Fix the Windows teardown bug in `tests/test_api.py` (dispose the engine before deleting `test_warfront.db`).

## 4. Data files (source of truth in git)

```
backend/data/equipment/<domain>/<slug>.json    one file per entry (small, reviewable diffs) — replaces equipment.json
backend/data/countries/<iso3>.json             force profiles
backend/data/history/eras.json, wars/<slug>.json
backend/data/glossary.json, treaties.json
```
`seed.py` upserts everything by slug; `export.py` writes the JSON Next.js needs, so the TypeScript files and the API never disagree.

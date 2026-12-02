# WARFRONT data-expansion ledger

Status per item: `not started` → `drafted` → `verified` (every number re-checked against ≥ 2 sources) → `published` (validated, built, viewed).
Update this file at the end of every batch. Open questions go in the last column.

Baseline (1 Dec 2026): 108 library entries; 46 countries with an editorial profile. TS validator: 0 errors, 129 warnings. Python validator (2 Dec 2026): 0 errors, 370 warnings (image-alt 108, operators 87, spec-label 83, two-sources 77, origin 14, units 1).

## Phase 0 — database foundation (2 Dec 2026)

| item | status | notes |
|---|---|---|
| Alembic migrations 0001 baseline + 0002 content model | published | tests/test_migrations.py guards drift |
| JSON source of truth: backend/data/equipment/<domain>/<slug>.json (108), countries (197), profiles (46), eras (8), glossary (39), treaties (14) | published | npm run data:to-backend re-exports TS data, keeping JSON-only fields |
| seed.py idempotent (migrate + upsert by slug/ISO3) | published | --reset refuses non-SQLite databases |
| API: operator/origin/subcategory/status filters, /countries/{iso3}, /countries/{iso3}/operates, /related, /history/eras, /glossary, /treaties | published | camelCase JSON matching TS types |
| Python validator (validate_data.py) | published | 0 errors, 370 warnings — the Phase A to-do list |
| images table + pipeline metadata (licence URL, file URL, title, date read); JSON can name new Commons files | published | alt text missing for all 108 primary images (warning) |
| export.py → src/data/generated/library.json | published | |
| /technology reads the API at build time, falls back to built-in data | published | footer line says which source was used |

## Phase A — upgrade existing naval and land entries (United States first)

| domain | slug | country | specs now | sources now | status | date | notes / open questions |
|---|---|---|---|---|---|---|---|
| land | m113 | United States | 2 | 1 | published | 2 Dec 2026 | 5 specs (crew, passengers, armour, engine, service); Army Fact File (2013 archive) + Wikipedia; no dimensions (Army file has none) — shown as —; no safe gallery image found (search results showed weapons firing) |
| land | m1-abrams | United States | 3 | 1 | published | 2 Dec 2026 | 9 specs; weight only in Army file — given in text with source; 5 variants; gallery 1991 parade (PD) |
| land | m2-bradley | United States | 2 | 1 | published | 2 Dec 2026 | 11 specs; weight, height, range differ between sources — both shown; no safe gallery image found |
| land | stryker | United States | 2 | 1 | published | 2 Dec 2026 | 7 specs; armour described generally (no protection levels, safety boundary); dimensions/engine one source only — shown as —; gallery M1126 (PD) |
| land | hemtt | United States | 2 | 1 | published | 2 Dec 2026 | 12 specs; Oshkosh A4 datasheet + Army Fact File + Wikipedia; engine 500 vs 515 hp shown; gallery M978 1984 (PD) |
| land | jltv | United States | 1 | 1 | published | 2 Dec 2026 | 2 specs only — weight, size, engine are on Wikipedia only (shown as —); army.mil + Oshkosh; quantities planned (Dec 2018); no gallery image found |
| land | m104-wolverine | United States | 2 | 1 | published | 2 Dec 2026 | 2 descriptive specs; 26 m bridge and 44 built are Wikipedia-only (in text, attributed); PEO bridging page unreachable; no gallery image found |
| land | assault-breacher-vehicle | United States | 2 | 1 | published | 2 Dec 2026 | 2 specs; crew/length Wikipedia-only (—); army.mil article (Mar 2012); 'full-width plough' removed from summary (unconfirmed); no gallery image found |
| naval | gerald-r-ford-class | United States | 4 | 2 | published | 2 Dec 2026 | 8 specs; sources All Hands + Navy CVN fact file + Wikipedia; no draught (one source only); 6 ships; gallery CVN-79 (PD) |
| naval | nimitz-class | United States | 4 | 2 | published | 2 Dec 2026 | 9 specs; displacement sources differ (97,000 short tons vs >100,000 long tons) — both shown; 10 ships; gallery CVN-76 (PD) |
| naval | uss-enterprise-cvn-65 | United States | 3 | 1 | published | 2 Dec 2026 | 8 specs; DANFS + Wikipedia; reactor count omitted (Wikipedia only); length/displacement differ by era — both shown; gallery 1962 (PD) |
| naval | arleigh-burke-class | United States | 3 | 2 | published | 2 Dec 2026 | 10 specs; Navy fact file (7 Jul 2026) + Wikipedia; beam 59 ft vs 66 ft shown; 99 ships (homeport region only); no range (one source); gallery DDG-125 (PD) |
| naval | virginia-class | United States | 2 | 2 | published | 2 Dec 2026 | 8 specs; commissioning date corrected 23 → 3 Oct 2004; crew 145 vs 135 shown; 40 boats; no test depth (one source); gallery SSN-783 (PD) |
| naval | uss-nautilus-ssn-571 | United States | 2 | 1 | published | 2 Dec 2026 | 8 specs; DANFS + Wikipedia; length/beam/draught differ slightly — both shown; gallery 1985 tow (PD) |
| naval | wasp-class | United States | 3 | 2 | published | 2 Dec 2026 | 9 specs; Navy fact file (21 Oct 2026) + Wikipedia; length 253.2 m vs 257 m shown; 8 ships incl. decommissioned LHD-6; no range (one source); gallery F-35B on LHD-1 (PD) |
| land | mark-i-tank | United Kingdom | 3 | 1 | not started | | |
| land | bmp-1 | Soviet Union | 2 | 1 | not started | | |
| land | leopard-2 | Germany | 3 | 1 | not started | | |
| land | merkava | Israel | 2 | 1 | not started | | |
| land | t-90 | Russia | 2 | 1 | not started | | |
| land | cv90 | Sweden | 2 | 1 | not started | | |
| land | challenger-2 | United Kingdom | 2 | 1 | not started | | |
| land | boxer | Germany / Netherlands | 1 | 1 | not started | | |
| land | k2-black-panther | South Korea | 2 | 1 | not started | | |
| land | arjun-tank | India | 4 | 1 | not started | | |
| land | type-99-tank | China | 4 | 1 | not started | | |
| land | type-10-tank | Japan | 4 | 1 | not started | | |
| land | altay-tank | Türkiye | 4 | 1 | not started | | |
| land | leclerc-tank | France | 4 | 1 | not started | | |
| land | t-72 | Soviet Union | 3 | 1 | not started | | |
| land | al-khalid-tank | Pakistan / China | 3 | 1 | not started | | |
| land | ratel-ifv | South Africa | 3 | 1 | not started | | |
| land | vbtp-mr-guarani | Brazil | 4 | 1 | not started | | |
| land | patria-amv | Finland | 3 | 1 | not started | | |
| land | k9-thunder | South Korea | 3 | 1 | not started | | |
| naval | queen-elizabeth-class | United Kingdom | 4 | 1 | not started | | |
| naval | ins-vikrant | India | 3 | 1 | not started | | |
| naval | type-45-destroyer | United Kingdom | 3 | 1 | not started | | |
| naval | fremm-frigate | France / Italy | 3 | 1 | not started | | |
| naval | astute-class | United Kingdom | 2 | 1 | not started | | |
| naval | mistral-class | France | 2 | 1 | not started | | |
| naval | hms-dreadnought-1906 | United Kingdom | 4 | 1 | not started | | |
| naval | type-055-destroyer | China | 3 | 1 | not started | | |
| naval | liaoning-carrier | China | 3 | 1 | not started | | |
| naval | admiral-kuznetsov | Soviet Union | 3 | 2 | not started | | |
| naval | izumo-class | Japan | 3 | 1 | not started | | |
| naval | sejong-the-great-class | South Korea | 3 | 1 | not started | | |
| naval | kolkata-class | India | 3 | 1 | not started | | |
| naval | hobart-class | Australia | 3 | 1 | not started | | |
| naval | valour-class | South Africa | 3 | 1 | not started | | |
| naval | kalvari-class | India | 3 | 1 | not started | | |
| naval | riachuelo-class | Brazil | 3 | 1 | not started | | |
| naval | type-212-submarine | Germany / Italy | 2 | 1 | not started | | |

## Phase A — remaining domains

| domain | slug | country | specs now | sources now | status | date | notes / open questions |
|---|---|---|---|---|---|---|---|
| air | f-35-lightning-ii | United States | 5 | 2 | not started | | |
| air | f-22-raptor | United States | 5 | 2 | not started | | |
| air | eurofighter-typhoon | Multinational (Europe) | 5 | 1 | not started | | |
| air | dassault-rafale | France | 12 | 1 | not started | | |
| air | saab-jas-39-gripen | Sweden | 12 | 1 | not started | | |
| air | sukhoi-su-57 | Russia | 5 | 1 | not started | | |
| air | chengdu-j-20 | China | 4 | 1 | not started | | |
| air | hal-tejas | India | 12 | 1 | not started | | |
| air | sukhoi-su-30mki | Russia / India | 12 | 1 | not started | | |
| air | f-16-fighting-falcon | United States | 11 | 1 | not started | | |
| air | chengdu-j-10 | China | 8 | 1 | not started | | |
| air | fa-18ef-super-hornet | United States | 4 | 2 | not started | | |
| air | f-117-nighthawk | United States | 3 | 1 | not started | | |
| air | b-2-spirit | United States | 4 | 2 | not started | | |
| air | lockheed-c-130-hercules | United States | 4 | 2 | not started | | |
| air | boeing-c-17-globemaster-iii | United States | 4 | 2 | not started | | |
| air | airbus-a400m-atlas | Multinational (Europe) | 5 | 1 | not started | | |
| air | boeing-e-3-sentry | United States | 3 | 2 | not started | | |
| air | lockheed-u-2 | United States | 3 | 2 | not started | | |
| air | lockheed-sr-71-blackbird | United States | 3 | 1 | not started | | |
| air | boeing-ah-64-apache | United States | 4 | 1 | not started | | |
| air | sikorsky-uh-60-black-hawk | United States | 4 | 1 | not started | | |
| air | boeing-ch-47-chinook | United States | 3 | 1 | not started | | |
| air | general-atomics-mq-9-reaper | United States | 4 | 2 | not started | | |
| air | northrop-grumman-rq-4-global-hawk | United States | 3 | 2 | not started | | |
| air | bayraktar-tb2 | Türkiye | 2 | 1 | not started | | |
| air | northrop-grumman-e-2-hawkeye | United States | 2 | 2 | not started | | |
| systems | radar-fundamentals | Multiple | 2 | 3 | not started | | |
| systems | aegis-spy-1 | United States | 2 | 2 | not started | | |
| systems | gps | United States | 3 | 2 | not started | | |
| systems | sputnik-1 | Soviet Union | 2 | 1 | not started | | |
| systems | wideband-global-satcom | United States | 2 | 2 | not started | | |
| systems | electronic-warfare | Multiple | 1 | 3 | not started | | |
| systems | codebreaking-colossus | United Kingdom | 2 | 2 | not started | | |
| systems | arpanet | United States | 2 | 1 | not started | | |
| systems | cyber-defence | Multiple | 1 | 3 | not started | | |
| systems | ai-in-defence | Multiple | 1 | 2 | not started | | |
| systems | missile-defence | Multiple | 2 | 2 | not started | | |
| systems | iron-dome | Israel | 1 | 1 | not started | | |
| air | kai-kf-21-boramae | South Korea | 5 | 1 | not started | | |
| air | kai-t-50-golden-eagle | South Korea | 5 | 1 | not started | | |
| air | mitsubishi-f-2 | Japan | 5 | 1 | not started | | |
| air | jf-17-thunder | Pakistan / China | 12 | 1 | not started | | |
| air | embraer-c-390-millennium | Brazil | 5 | 1 | not started | | |
| air | embraer-super-tucano | Brazil | 5 | 1 | not started | | |
| air | kawasaki-c-2 | Japan | 5 | 1 | not started | | |
| air | kawasaki-p-1 | Japan | 5 | 1 | not started | | |
| air | shinmaywa-us-2 | Japan | 5 | 1 | not started | | |
| air | xian-y-20 | China | 5 | 1 | not started | | |
| air | mil-mi-8 | Soviet Union | 5 | 1 | not started | | |
| air | hal-prachand | India | 5 | 1 | not started | | |
| air | hal-dhruv | India | 4 | 1 | not started | | |
| air | denel-rooivalk | South Africa | 4 | 1 | not started | | |
| systems | glonass | Soviet Union | 2 | 1 | not started | | |
| systems | galileo-gnss | Multinational (Europe) | 2 | 1 | not started | | |

## Phase B — country by country

| tier | country | air | naval | land | systems | history | notes / open questions |
|---|---|---|---|---|---|---|---|
| 1 | United States | not started | drafted (7/7 existing classes verified; new classes not started) | drafted (8/8 existing entries verified; new entries not started) | not started | not started | |
| 1 | China | not started | not started | not started | not started | not started | |
| 1 | Russia | not started | not started | not started | not started | not started | |
| 1 | India | not started | not started | not started | not started | not started | |
| 1 | United Kingdom | not started | not started | not started | not started | not started | |
| 1 | France | not started | not started | not started | not started | not started | |
| 1 | Germany | not started | not started | not started | not started | not started | |
| 1 | Japan | not started | not started | not started | not started | not started | |
| 1 | South Korea | not started | not started | not started | not started | not started | |
| 1 | Israel | not started | not started | not started | not started | not started | |
| 2 | Türkiye | not started | not started | not started | not started | not started | |
| 2 | Italy | not started | not started | not started | not started | not started | |
| 2 | Pakistan | not started | not started | not started | not started | not started | |
| 2 | Brazil | not started | not started | not started | not started | not started | |
| 2 | Australia | not started | not started | not started | not started | not started | |
| 2 | Canada | not started | not started | not started | not started | not started | |
| 2 | Saudi Arabia | not started | not started | not started | not started | not started | |
| 2 | Iran | not started | not started | not started | not started | not started | |
| 2 | Poland | not started | not started | not started | not started | not started | |
| 2 | Spain | not started | not started | not started | not started | not started | |
| 2 | Ukraine | not started | not started | not started | not started | not started | |
| 2 | Egypt | not started | not started | not started | not started | not started | |
| 2 | Taiwan | not started | not started | not started | not started | not started | |
| 2 | Indonesia | not started | not started | not started | not started | not started | |
| 2 | Sweden | not started | not started | not started | not started | not started | |
| 2 | Netherlands | not started | not started | not started | not started | not started | |
| 2 | Norway | not started | not started | not started | not started | not started | |
| 2 | Greece | not started | not started | not started | not started | not started | |
| 2 | United Arab Emirates | not started | not started | not started | not started | not started | |
| 2 | Singapore | not started | not started | not started | not started | not started | |
| 2 | South Africa | not started | not started | not started | not started | not started | |
| 2 | Vietnam | not started | not started | not started | not started | not started | |
| 2 | Thailand | not started | not started | not started | not started | not started | |
| 2 | Mexico | not started | not started | not started | not started | not started | |
| 2 | Argentina | not started | not started | not started | not started | not started | |
| 3 | Remaining countries with an editorial profile | | | | | | listed when reached |
| 4 | 126 statistics-only countries (short profiles) | | | | | | |
| 5 | 25 limited-data countries | | | | | | write only what is reliably public |

## Phase C — history

| item | status | date | notes |
|---|---|---|---|
| More events per era (global balance) | not started | | |
| Wars and conflicts by country | not started | | |
| Weapons and systems used in each war | not started | | |

## Phase D — connect everything

| item | status | date | notes |
|---|---|---|---|
| Country “What it operates” tab from operators[] | not started | | |
| Search index, filters, Compare, Challenges, Glossary, sitemap | not started | | |

## Bulk web fill (2 Dec 2026)

At the user's request, the 93 entries not yet verified were filled from their Wikipedia infoboxes without cross-checking (`backend/batches/wiki_fetch.py` + `wiki_fill.py`): 576 spec figures added, existing figures kept, each new figure cites the entry's Wikipedia source (read 2 Dec 2026). Entries are not stamped `lastVerified`; pages say the figures have not been cross-checked. Armour/protection fields and missile ranges are never copied. Systems entries (concept pages) and TB2, F-16, JF-17, Kalvari class gained nothing (no usable infobox or already complete).
Second pass (`backend/batches/wiki_history.py`): 173 variants (name + first sentence of the Wikipedia "Variants" section), 136 milestones (infobox first flight, service entry, production, laid down/launched/commissioned) and 22 combat-history rows (land infobox "wars" list) added, all citing the Wikipedia source and unchecked.

## Phases B–E (2 Dec 2026, Wikipedia-based, not cross-checked — at the user's request)

| Phase | What | Status |
|---|---|---|
| Clean-up | 685 operator rows (Wikipedia operator lists; captured / non-state / on-order users skipped), 92 descriptions (Wikipedia lead), 93 alt texts, standard spec labels, origin ISO3 for Soviet and multinational designs, lint ignores vendored film libraries | published |
| Gallery | 75 Commons gallery photos, each checked on a contact sheet (no prominent people, no weapons firing, no models or mismatches) | published |
| B — new entries | 55 entries (`backend/batches/b01_new_entries.py`): 17 air, 17 land, 16 naval, 5 systems across 20 countries; editorial summary and significance written for WARFRONT, everything else from Wikipedia; primary photos checked on contact sheets | published |
| C — history | 37 dated events added across the 8 eras (each with a Wikipedia source), events sorted by date | published |
| D — connect | country pages "What it operates" (from operators), photo viewer (full-screen, keyboard), long operator lists collapse, sitemap.xml + robots.txt; search index picks up new entries/events automatically | published |
| E — go live | `DEPLOY.md` written (Neon, Render, Vercel steps); nothing deployed — needs the user's accounts | ready, not run |

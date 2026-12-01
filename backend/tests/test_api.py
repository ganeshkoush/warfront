import json
import os
from pathlib import Path

import pytest

# Use a throw-away database for tests, set BEFORE the app is imported.
os.environ["DATABASE_URL"] = "sqlite:///./test_warfront.db"
os.environ["ADMIN_TOKEN"] = "test-token"

from fastapi.testclient import TestClient  # noqa: E402

from app.database import engine  # noqa: E402
from app.main import app  # noqa: E402
from seed import seed  # noqa: E402

DATA = Path(__file__).parent.parent / "data"
SOURCE = [json.loads(p.read_text(encoding="utf-8")) for p in sorted((DATA / "equipment").glob("*/*.json"))]


@pytest.fixture(scope="module")
def client():
    Path("test_warfront.db").unlink(missing_ok=True)
    seed()
    with TestClient(app) as c:
        yield c
    engine.dispose()  # release the SQLite file so Windows lets us delete it
    Path("test_warfront.db").unlink(missing_ok=True)


def test_health(client):
    assert client.get("/health").json() == {"status": "ok"}


def test_every_source_entry_is_in_the_database(client):
    r = client.get("/api/equipment", params={"limit": 1}).json()
    assert r["total"] == len(SOURCE)


def test_detail_matches_source_data(client):
    for entry in SOURCE:
        got = client.get(f"/api/equipment/{entry['slug']}").json()
        assert got["name"] == entry["name"]
        assert [(s["label"], s["value"], bool(s.get("estimate"))) for s in entry["specs"]] == \
               [(s["label"], s["value"], s["estimate"]) for s in got["specs"]]
        assert [(s["label"], s["url"]) for s in entry["sources"]] == [(s["label"], s["url"]) for s in got["sources"]]
        assert entry.get("facts") == got.get("facts")


def test_seed_is_idempotent(client):
    before = client.get("/api/equipment", params={"limit": 1}).json()["total"]
    counts = seed()
    assert counts["equipment_created"] == 0 and counts["equipment_updated"] == len(SOURCE)
    assert client.get("/api/equipment", params={"limit": 1}).json()["total"] == before


def test_camel_case_and_images(client):
    f16 = client.get("/api/equipment/f-16-fighting-falcon").json()
    assert "enteredService" not in f16 or isinstance(f16["enteredService"], str)
    primary = [i for i in f16["images"] if i["isPrimary"]]
    assert len(primary) == 1 and primary[0]["key"] == "f16" and primary[0]["license"]
    assert primary[0]["local"]["widths"]


def test_operators_link_to_countries(client):
    rafale = client.get("/api/equipment/dassault-rafale").json()
    ind = next(o for o in rafale["operators"] if o["iso3"] == "IND")
    assert ind["country"] == "India" and ind["slug"] == "india"
    operates = client.get("/api/countries/IND/operates").json()
    assert {"dassault-rafale", "hal-tejas", "sukhoi-su-30mki"} <= {x["slug"] for x in operates}
    by_operator = client.get("/api/equipment", params={"operator": "ind", "limit": 200}).json()
    assert by_operator["total"] == len({x["slug"] for x in operates})


def test_country_profile_and_reference_endpoints(client):
    india = client.get("/api/countries/IND").json()
    assert india["name"] == "India" and india["profile"]["overview"] and india["operates"] >= 3
    assert client.get("/api/countries/XYZ").status_code == 404
    assert len(client.get("/api/history/eras").json()) == len(json.loads((DATA / "history" / "eras.json").read_text(encoding="utf-8")))
    assert len(client.get("/api/glossary").json()) == len(json.loads((DATA / "glossary.json").read_text(encoding="utf-8")))
    treaties = client.get("/api/treaties").json()
    assert treaties[0]["signedYear"] <= treaties[-1]["signedYear"]


def test_filters(client):
    air = client.get("/api/equipment", params={"domain": "air", "limit": 200}).json()
    assert air["total"] == sum(1 for e in SOURCE if e["domain"] == "air")
    us = client.get("/api/equipment", params={"country": "united states", "limit": 200}).json()
    assert us["total"] == sum(1 for e in SOURCE if e["country"] == "United States")
    hits = client.get("/api/equipment", params={"q": "stealth"}).json()
    assert hits["total"] > 0
    made_in_india = client.get("/api/equipment", params={"origin": "IND", "limit": 200}).json()
    assert "hal-tejas" in {i["slug"] for i in made_in_india["items"]}


def test_related_falls_back_to_category(client):
    rel = client.get("/api/equipment/hal-tejas/related").json()
    assert rel and all(r["domain"] == "air" for r in rel)


def test_pagination_and_sort(client):
    page = client.get("/api/equipment", params={"limit": 5, "offset": 5, "sort": "year", "order": "desc"}).json()
    years = [i["year"] for i in page["items"]]
    assert len(years) == 5 and years == sorted(years, reverse=True)


def test_countries_and_domains(client):
    countries = client.get("/api/countries").json()
    assert sum(c["count"] for c in countries) == len(SOURCE)
    domains = client.get("/api/domains").json()
    assert {d["domain"] for d in domains} == {"air", "naval", "land", "systems"}


def test_404(client):
    assert client.get("/api/equipment/nope").status_code == 404


def test_write_requires_token_and_works(client):
    new = {"slug": "test-entry", "name": "Test", "domain": "air", "category": "Fighter", "country": "Testland",
           "year": 2000, "milestone": "m", "image": "x", "summary": "s", "significance": "g",
           "specs": [{"label": "Crew", "value": "1"}], "sources": [{"label": "L", "url": "https://example.org"}]}
    assert client.post("/api/equipment", json=new).status_code == 401
    h = {"X-Admin-Token": "test-token"}
    assert client.post("/api/equipment", json=new, headers=h).status_code == 201
    assert client.post("/api/equipment", json=new, headers=h).status_code == 409
    assert client.delete("/api/equipment/test-entry", headers=h).status_code == 204
    assert client.get("/api/equipment/test-entry").status_code == 404

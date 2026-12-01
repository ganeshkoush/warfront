import json
import os
from pathlib import Path

import pytest

# Use a throw-away database for tests, set BEFORE the app is imported.
os.environ["DATABASE_URL"] = "sqlite:///./test_warfront.db"
os.environ["ADMIN_TOKEN"] = "test-token"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from seed import seed  # noqa: E402

SOURCE = json.loads((Path(__file__).parent.parent / "data" / "equipment.json").read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def client():
    seed(reset=True)
    with TestClient(app) as c:
        yield c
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
        assert entry["sources"] == got["sources"]
        assert entry.get("facts") == got["facts"]


def test_filters(client):
    air = client.get("/api/equipment", params={"domain": "air", "limit": 200}).json()
    assert air["total"] == sum(1 for e in SOURCE if e["domain"] == "air")
    us = client.get("/api/equipment", params={"country": "united states", "limit": 200}).json()
    assert us["total"] == sum(1 for e in SOURCE if e["country"] == "United States")
    hits = client.get("/api/equipment", params={"q": "stealth"}).json()
    assert hits["total"] > 0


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

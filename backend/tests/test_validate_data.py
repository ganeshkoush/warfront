"""Runs the data validator: the build fails on any error; warnings are the to-do list for Phase A."""
import json
import shutil
from pathlib import Path

from validate_data import DATA, validate


def test_data_has_no_errors():
    errors = [i for i in validate() if i.level == "error"]
    assert errors == [], "\n".join(f"{i.where}: {i.message}" for i in errors)


def test_validator_catches_problems(tmp_path: Path):
    """Copy the data, break it on purpose, and check each problem is reported."""
    d = tmp_path / "data"
    shutil.copytree(DATA, d)
    f = d / "equipment" / "air" / "dassault-rafale.json"
    e = json.loads(f.read_text(encoding="utf-8"))
    e["operators"].append({"iso3": "XXX", "role": "operator"})            # unknown country
    e["operators"].append(dict(e["operators"][0]))                       # duplicate operator
    e["related"] = ["no-such-entry"]                                     # broken link
    e["milestones"] = [{"date": "2010", "text": "b"}, {"date": "1990", "text": "a"}]  # out of order
    e["sources"][0].pop("read", None)                                    # source without a date read
    e.pop("imageAlt", None)                                              # photo without alt text
    e["lastVerified"] = "2 Dec 2026"                                     # now the full bar applies
    f.write_text(json.dumps(e), encoding="utf-8")
    rules = {(i.level, i.rule) for i in validate(d) if i.where == "air/dassault-rafale"}
    for expected in ["operator-country", "operator-dupe", "related-target", "chronology", "reference-read", "spec-two-sources", "image-alt"]:
        assert ("error", expected) in rules, expected

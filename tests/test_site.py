"""The page must stay private to search engines, self-contained and true to its data."""

import json
import re
from pathlib import Path

from tools.data import convert
from utils.version import read_version

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
HTML = (SITE / "index.html").read_text(encoding="utf-8")
DATA = json.loads((SITE / "data" / "eurostat-ai.json").read_text(encoding="utf-8"))


def one(value: float) -> str:
    return f"{int(value * 10 + 0.5 + 1e-6) / 10:.1f}"


def test_page_is_kept_out_of_search_engines_until_launch():
    assert re.search(r'<meta name="robots" content="noindex', HTML)


def test_robots_txt_lets_crawlers_read_the_noindex():
    assert "Disallow" not in (SITE / "robots.txt").read_text(encoding="utf-8")


def test_figures_in_the_text_match_the_data():
    shown = dict(re.findall(r'data-fig="(\w+)">([^<]+)<', HTML))
    top, bottom = DATA["countries"][0], DATA["countries"][-1]
    assert (top["name"], bottom["name"]) == ("Denmark", "Romania")
    assert shown == {
        "top": one(top["all"][-1]),
        "eu": one(DATA["eu"]["all"][-1]),
        "bottom": one(bottom["all"][-1]),
        "ratio": str(round(top["all"][-1] / bottom["all"][-1])),
        "countries": str(len(DATA["countries"])),
        "updated": DATA["updated"],
    }


def test_nothing_is_loaded_from_other_sites():
    loaded = re.findall(r'(?:src|href)="(https?:[^"]+)"', re.sub(r"<a [^>]*>", "", HTML))
    code = (SITE / "style.css").read_text(encoding="utf-8") + (SITE / "app.js").read_text(encoding="utf-8")
    assert not loaded and not re.search(r"(?:url|fetch)\(['\"]?https?:", code)


def test_local_files_exist():
    css = (SITE / "style.css").read_text(encoding="utf-8")
    names = re.findall(r'(?:src|href)="(?!https?:|mailto:|#)([^"]+)"', HTML) + re.findall(r"url\('([^']+)'\)", css)
    assert names and not [n for n in names if not (SITE / n).exists()]


def test_section_links_resolve():
    ids = set(re.findall(r'id="([\w-]+)"', HTML))
    assert set(re.findall(r'href="#([\w-]+)"', HTML)) <= ids


def test_open_questions_are_not_presented_as_settled():
    text = re.sub(r"<[^>]+>", " ", HTML).lower()
    assert not re.search(r"[€$£]\s?\d|per month|subscri|nigeria|emirates", text)


def test_versions_match():
    major, minor = read_version(ROOT)
    assert f'version = "{major}.{minor}.0"' in (ROOT / "pyproject.toml").read_text(encoding="utf-8")


def test_convert_reads_the_eurostat_format():
    axis = {
        "freq": ["A"],
        "size_emp": ["10-49", "50-249", "GE10", "GE250"],
        "geo": ["EU27_2020", "EA", "PT", "MK"],
        "time": ["2024", "2025"],
    }
    raw = {
        "updated": "2026-06-15T11:00:00+0200",
        "id": list(axis),
        "size": [len(v) for v in axis.values()],
        "dimension": {k: {"category": {"index": {c: i for i, c in enumerate(v)}}} for k, v in axis.items()},
        "value": {str(i): float(i) for i in range(32) if i not in (22, 23)},
        "status": {"21": "b"},
    }
    raw["dimension"]["geo"]["category"]["label"] = {g: g for g in axis["geo"]}
    out = convert(raw)
    assert [c["code"] for c in out["countries"]] == ["PT"]
    assert out["countries"][0] == {
        "code": "PT",
        "name": "PT",
        "all": [20.0, 21.0],
        "breaks": ["2025"],
        "small": 5.0,
        "medium": 13.0,
        "large": 29.0,
    }

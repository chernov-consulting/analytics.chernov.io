"""data.* tasks: refresh the public figures shown on the page."""

import json
import ssl
import urllib.request
from pathlib import Path

import certifi
from invoke import Collection, task

from utils.logging import configure_logging, success

ROOT = Path(__file__).resolve().parent.parent
TARGET = ROOT / "site" / "data" / "eurostat-ai.json"
API = (
    "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/isoc_eb_ai"
    "?format=JSON&lang=EN&indic_is=E_AI_TANY&unit=PC_ENT"
)
SIZES = {"small": "10-49", "medium": "50-249", "large": "GE250"}
SKIP = {"EU27_2020", "EA"}


def convert(raw: dict) -> dict:
    """Turn Eurostat's flat JSON-stat into the small table the page uses."""
    dims, sizes = raw["id"], raw["size"]
    index = {d: raw["dimension"][d]["category"]["index"] for d in dims}
    names = raw["dimension"]["geo"]["category"]["label"]
    years = sorted(index["time"])

    def position(**where) -> str:
        total = 0
        for dim, size in zip(dims, sizes, strict=True):
            total = total * size + (index[dim][where[dim]] if dim in where else 0)
        return str(total)

    def row(geo: str) -> dict:
        cells = [position(geo=geo, size_emp="GE10", time=y) for y in years]
        latest = {k: raw["value"].get(position(geo=geo, size_emp=v, time=years[-1])) for k, v in SIZES.items()}
        breaks = [y for y, c in zip(years, cells, strict=True) if "b" in raw.get("status", {}).get(c, "")]
        return {"name": names[geo], "all": [raw["value"].get(c) for c in cells], "breaks": breaks, **latest}

    countries = [{"code": g, **row(g)} for g in index["geo"] if g not in SKIP]
    countries = [c for c in countries if c["all"][-1] is not None]
    countries.sort(key=lambda c: -c["all"][-1])
    return {"updated": raw["updated"][:10], "years": years, "eu": row("EU27_2020"), "countries": countries}


@task
def refresh(c):
    """Download the Eurostat table again. The tests then say which figures in the text need an update."""
    configure_logging()
    context = ssl.create_default_context(cafile=certifi.where())
    with urllib.request.urlopen(API, timeout=60, context=context) as response:
        data = convert(json.load(response))
    TARGET.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    success(f"{len(data['countries'])} countries, updated by Eurostat on {data['updated']}")


ns = Collection(refresh)

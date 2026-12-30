"""Version helpers.

The version lives in two places that must stay in sync, as in the cv repo:
the first `## vX.Y` heading in CHANGELOG.md and `version` in pyproject.toml (X.Y.0).
"""

import re
from datetime import date
from pathlib import Path

HEADING = re.compile(r"^## v(\d+)\.(\d+)\b.*$", re.MULTILINE)


def read_version(root: Path) -> tuple[int, int]:
    """Return (major, minor) from the first `## vX.Y` heading of CHANGELOG.md."""
    changelog = root / "CHANGELOG.md"
    match = HEADING.search(changelog.read_text(encoding="utf-8"))
    if not match:
        raise SystemExit(f"No '## vX.Y' heading found in {changelog}")
    return int(match.group(1)), int(match.group(2))


def bump_version(version: tuple[int, int], part: str) -> tuple[int, int]:
    major, minor = version
    if part == "major":
        return major + 1, 0
    if part == "minor":
        return major, minor + 1
    raise SystemExit(f"Unknown part '{part}'. Use 'minor' or 'major'.")


def write_version(root: Path, version: tuple[int, int], note: str) -> None:
    """Add a new changelog section at the top and sync pyproject.toml."""
    major, minor = version
    changelog = root / "CHANGELOG.md"
    text = changelog.read_text(encoding="utf-8")
    first = HEADING.search(text)
    section = f"## v{major}.{minor} - {date.today().isoformat()}\n\n- {note}\n\n"
    text = text[: first.start()] + section + text[first.start() :] if first else text + "\n" + section
    changelog.write_text(text, encoding="utf-8")

    pyproject = root / "pyproject.toml"
    content = pyproject.read_text(encoding="utf-8")
    content = re.sub(r'^version = "[^"]*"', f'version = "{major}.{minor}.0"', content, count=1, flags=re.MULTILINE)
    pyproject.write_text(content, encoding="utf-8")

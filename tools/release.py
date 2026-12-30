"""release.* tasks: the repo version."""

from invoke import Collection, task

from tools.data import ROOT
from utils.logging import configure_logging, success
from utils.version import bump_version, read_version, write_version


@task
def bump(c, note, part="minor"):
    """Bump the version in CHANGELOG.md and pyproject.toml.

    Args:
        note: One line for the new changelog section.
        part: 'minor' or 'major'.
    """
    configure_logging()
    new = bump_version(read_version(ROOT), part)
    write_version(ROOT, new, note)
    success(f"Version is now v{new[0]}.{new[1]}")


ns = Collection(bump)

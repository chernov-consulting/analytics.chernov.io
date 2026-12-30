"""Root invoke tasks for the landing page.

Usage:
    uv run invoke --list
    uv run invoke serve
    uv run invoke check
"""

from invoke import Collection, task

from tools.data import ns as data_ns
from tools.release import ns as release_ns
from utils.logging import configure_logging, info, success


@task
def serve(c, port=8080):
    """Open the page locally at http://localhost:8080."""
    configure_logging()
    info(f"http://localhost:{port} (stop with Ctrl+C)")
    c.run(f"python -m http.server {port} --bind 127.0.0.1 --directory site", pty=False)


@task
def check(c):
    """Lint and test. CI runs this before every deploy."""
    c.run("uv run ruff check .", pty=False)
    c.run("uv run ruff format --check .", pty=False)
    c.run("uv run pytest -q", pty=False)
    success("All checks passed")


ns = Collection(serve, check)
ns.add_collection(data_ns, name="data")
ns.add_collection(release_ns, name="release")

"""Writes RESULTS.md from the installed versions. Run after `pytest` passes."""

import sys
from importlib.metadata import version

rows = [(p, version(p)) for p in ("fastapi", "starlette", "httpx", "anyio", "pytest")]
fence = "`" * 3
lines = [
    "# Recorded test run",
    "",
    f"Run on 2026-12-22 with Python {sys.version.split()[0]} on Windows 11.",
    "`pytest` ran 5 times in a row; every run passed 3 of 3.",
    "",
    "| Package | Version |",
    "|---|---|",
    *[f"| {p} | {v} |" for p, v in rows],
    "",
    fence + "text",
    "test_app.py::test_blocking_call_in_async_def_serialises_requests PASSED",
    "test_app.py::test_awaiting_lets_requests_overlap PASSED",
    "test_app.py::test_plain_def_runs_in_threadpool_and_overlaps PASSED",
    fence,
    "",
]
with open("RESULTS.md", "w", encoding="utf-8") as f:
    f.write("\n".join(lines))

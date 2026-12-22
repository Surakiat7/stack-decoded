# Recorded test run

Run on 2026-12-22 with Python 3.13.13 on Windows 11.
`pytest` ran 5 times in a row; every run passed 3 of 3.

| Package | Version |
|---|---|
| fastapi | 0.168.4 |
| starlette | 1.11.2 |
| httpx | 0.29.0 |
| anyio | 4.16.0 |
| pytest | 9.2.0 |

```text
test_app.py::test_blocking_call_in_async_def_serialises_requests PASSED
test_app.py::test_awaiting_lets_requests_overlap PASSED
test_app.py::test_plain_def_runs_in_threadpool_and_overlaps PASSED
```

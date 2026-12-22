"""Two requests at once: do they overlap?

The 0.2 s sleeps are the slow work being demonstrated, not a timing trick:
the assertions look only at the order of start/end events.
"""

import asyncio

import httpx
import pytest

from app import app, events


async def two_at_once(path: str) -> list[tuple[str, str]]:
    events.clear()
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        a = client.get(f"{path}/A")
        b = client.get(f"{path}/B")
        responses = await asyncio.gather(a, b)
    assert [r.status_code for r in responses] == [200, 200]
    return list(events)


# region tests
@pytest.mark.anyio
async def test_blocking_call_in_async_def_serialises_requests():
    order = await two_at_once("/report/blocking")
    # B cannot even start until A has finished.
    assert order == [("start", "A"), ("end", "A"), ("start", "B"), ("end", "B")]


@pytest.mark.anyio
async def test_awaiting_lets_requests_overlap():
    order = await two_at_once("/report/awaiting")
    assert order[:2] == [("start", "A"), ("start", "B")]


@pytest.mark.anyio
async def test_plain_def_runs_in_threadpool_and_overlaps():
    order = await two_at_once("/report/sync")
    starts_before_first_end = order.index(next(e for e in order if e[0] == "end"))
    assert starts_before_first_end == 2
# endregion


@pytest.fixture
def anyio_backend():
    return "asyncio"

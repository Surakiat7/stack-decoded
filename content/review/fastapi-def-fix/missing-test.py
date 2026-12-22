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

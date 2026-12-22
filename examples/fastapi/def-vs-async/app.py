"""Stack Decoded FastAPI 06: what a blocking call does inside async def.

Each endpoint simulates a slow dependency for 0.2 s and records when it
starts and ends, so a test can see whether two requests overlapped.
"""

import asyncio
import time

from fastapi import FastAPI

app = FastAPI()
events: list[tuple[str, str]] = []


# region blocking
@app.get("/report/blocking/{name}")
async def report_blocking(name: str):
    events.append(("start", name))
    time.sleep(0.2)  # blocks the event loop: nothing else runs meanwhile
    events.append(("end", name))
    return {"name": name}
# endregion


# region awaiting
@app.get("/report/awaiting/{name}")
async def report_awaiting(name: str):
    events.append(("start", name))
    await asyncio.sleep(0.2)  # yields: other requests run while we wait
    events.append(("end", name))
    return {"name": name}
# endregion


# region threadpool
@app.get("/report/sync/{name}")
def report_sync(name: str):
    events.append(("start", name))
    time.sleep(0.2)  # plain def runs in a worker thread, so the loop stays free
    events.append(("end", name))
    return {"name": name}
# endregion

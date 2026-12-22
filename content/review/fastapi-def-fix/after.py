import requests

from .db import save_report


@app.post("/projects/{project_id}/reports")
def build_report(project_id: int):
    # requests and save_report both block. As a plain def, FastAPI runs this
    # in its threadpool, so other requests keep being served meanwhile.
    response = requests.get(f"{ANALYTICS_URL}/projects/{project_id}", timeout=10)
    response.raise_for_status()
    return save_report(project_id, response.json())

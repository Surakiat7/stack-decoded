import requests

from .db import save_report


@app.post("/projects/{project_id}/reports")
async def build_report(project_id: int):
    data = requests.get(f"{ANALYTICS_URL}/projects/{project_id}").json()
    return save_report(project_id, data)

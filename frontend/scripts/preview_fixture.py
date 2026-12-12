"""Serve the local VietRoute build and fixture API on one loopback origin."""

import os
import sys
from pathlib import Path

import uvicorn
from fastapi.staticfiles import StaticFiles


def main() -> None:
    frontend = Path(__file__).resolve().parents[1]
    dist = frontend / "dist"
    if not (dist / "index.html").is_file():
        raise SystemExit("Missing frontend/dist. Run npm run build:fixture in frontend first.")

    # Configure the fixture process before the application builds its service graph.
    os.environ["SE214_ENV"] = "development"
    os.environ["SE214_DATA_MODE"] = "fixture"
    os.environ["SE214_ALLOWED_ORIGINS"] = ""
    for key in ("SE214_GEMINI_API_KEY", "SE214_ORS_API_KEY"):
        os.environ.pop(key, None)
    sys.path.insert(0, str(frontend.parent / "backend"))
    from app.main import app

    app.mount("/", StaticFiles(directory=dist, html=True), name="vietroute-preview")
    uvicorn.run(app, host="127.0.0.1", port=4152, access_log=False)


if __name__ == "__main__":
    main()

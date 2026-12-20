"""Run a same-origin VietRoute preview. Keys stay in the loopback backend process."""

import argparse
import os
import sys
from pathlib import Path

import uvicorn
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware

ROOT = Path(__file__).resolve().parents[2]
KEYS = ("SE214_GEMINI_API_KEY", "SE214_ORS_API_KEY")


def serve(mode: str, env_file: Path | None = None) -> None:
    dist = ROOT / "frontend" / "dist"
    if not (dist / "index.html").is_file():
        raise SystemExit("Missing frontend/dist. Run npm run build:local in frontend.")
    if mode == "live":
        if env_file is not None:
            from dotenv import dotenv_values

            if not env_file.is_file():
                raise SystemExit("Backend environment file not found.")
            values = dotenv_values(env_file, interpolate=False, encoding="utf-8-sig")
            for name in (*KEYS, "SE214_GEMINI_MODEL", "SE214_PROVIDER_TIMEOUT_SECONDS"):
                if values.get(name):
                    os.environ[name] = str(values[name])
        # These capabilities are opt-in on deployments, enabled for the loopback preview.
        os.environ.setdefault("SE214_PREFERENCE_INTERPRETER", "1")
        os.environ.setdefault("SE214_TRIP_MATRIX", "1")
        missing = [name for name in KEYS if not os.getenv(name, "").strip()]
        if missing:
            raise SystemExit("Missing backend configuration: " + ", ".join(missing))
    elif mode == "fixture":
        for name in KEYS:
            os.environ.pop(name, None)
    else:
        raise SystemExit("Unknown data mode.")

    # Set explicitly before importing the service graph. Never inherit an external ORS host.
    os.environ.pop("SE214_ORS_BASE_URL", None)
    os.environ["SE214_ENV"] = "development"
    os.environ["SE214_DATA_MODE"] = mode
    os.environ["SE214_ALLOWED_ORIGINS"] = ""
    sys.path.insert(0, str(ROOT / "backend"))
    from app.main import app

    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])
    app.mount("/", StaticFiles(directory=dist, html=True), name="vietroute-preview")
    port = 4152 if mode == "live" else 4153
    uvicorn.run(app, host="127.0.0.1", port=port, access_log=False, proxy_headers=False)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--env-file", type=Path, help="Private backend environment file")
    args = parser.parse_args()
    serve("live", args.env_file)

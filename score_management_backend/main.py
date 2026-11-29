from fastapi import FastAPI

from app.api import router


def create_app() -> FastAPI:
    """Create the FastAPI app. Wire DB-backed repositories via dependency_overrides."""
    app = FastAPI(
        title="Score Management & Leaderboard API",
        version="1.0.0",
    )
    app.include_router(router)
    return app


app = create_app()

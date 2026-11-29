from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.auth import get_current_actor, require_admin_actor
from app.schemas import (
    Actor,
    LeaderboardResponse,
    ScoreCreateRequest,
    ScoreResponse,
    ScoreUpdateRequest,
)
from app.services import DomainError, LeaderboardService, ScoreService

router = APIRouter(prefix="/api/v1", tags=["Scores & Leaderboard"])


def get_score_service() -> ScoreService:
    raise NotImplementedError("Wire ScoreService via FastAPI dependency_overrides.")


def get_leaderboard_service() -> LeaderboardService:
    raise NotImplementedError("Wire LeaderboardService via FastAPI dependency_overrides.")


def _handle_domain_error(exc: DomainError) -> HTTPException:
    return HTTPException(status_code=exc.status_code, detail=str(exc))


@router.post("/scores", response_model=ScoreResponse, status_code=status.HTTP_201_CREATED)
def create_score(
    payload: ScoreCreateRequest,
    admin: Actor = Depends(require_admin_actor),
    service: ScoreService = Depends(get_score_service),
) -> ScoreResponse:
    try:
        return service.create_score(payload, admin)
    except DomainError as exc:
        raise _handle_domain_error(exc) from exc


@router.put("/scores/{score_id}", response_model=ScoreResponse)
def update_score(
    score_id: str,
    payload: ScoreUpdateRequest,
    admin: Actor = Depends(require_admin_actor),
    service: ScoreService = Depends(get_score_service),
) -> ScoreResponse:
    try:
        return service.update_score(score_id, payload, admin)
    except DomainError as exc:
        raise _handle_domain_error(exc) from exc


@router.get("/scores", response_model=list[ScoreResponse])
def list_scores(
    team_id: str | None = Query(default=None),
    round_id: str | None = Query(default=None),
    include_unpublished: bool = Query(default=False),
    actor: Actor | None = Depends(get_current_actor),
    service: ScoreService = Depends(get_score_service),
) -> list[ScoreResponse]:
    try:
        return service.list_scores(
            actor,
            team_id=team_id,
            round_id=round_id,
            include_unpublished=include_unpublished,
        )
    except DomainError as exc:
        raise _handle_domain_error(exc) from exc


@router.get("/leaderboard", response_model=LeaderboardResponse)
def get_leaderboard(
    round_id: str | None = Query(default=None),
    include_unpublished: bool = Query(default=False),
    actor: Actor | None = Depends(get_current_actor),
    service: LeaderboardService = Depends(get_leaderboard_service),
) -> LeaderboardResponse:
    try:
        return service.get_leaderboard(
            actor,
            round_id=round_id,
            include_unpublished=include_unpublished,
        )
    except DomainError as exc:
        raise _handle_domain_error(exc) from exc

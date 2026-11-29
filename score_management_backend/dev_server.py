import uvicorn

from app.api import get_leaderboard_service, get_score_service
from app.services import LeaderboardService, ScoreService
from main import create_app
from tests.fakes import InMemoryRepos

repos = InMemoryRepos()
score_svc = ScoreService(repos, repos, repos, repos)
lb_svc = LeaderboardService(repos, repos, repos, repos)

app = create_app()
app.dependency_overrides[get_score_service] = lambda: score_svc
app.dependency_overrides[get_leaderboard_service] = lambda: lb_svc

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)

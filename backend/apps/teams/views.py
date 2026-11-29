"""Team endpoints. Persistence stays blocked until ownership is authoritative."""

from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.permissions import IsTeamUser

from .serializers import TeamDetailSerializer, TeamRegistrationSerializer
from .services import get_my_team, register_team, update_my_team


class TeamRegistrationView(APIView):
    permission_classes = (IsTeamUser,)

    def post(self, request):
        serializer = TeamRegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        team = register_team(serializer.validated_data, request.user)
        return Response(TeamDetailSerializer(team).data, status=201)


class MyTeamDetailView(APIView):
    permission_classes = (IsTeamUser,)

    def get(self, request):
        team = get_my_team(request.user)
        return Response(TeamDetailSerializer(team).data)

    def put(self, request):
        team = update_my_team(request.user, request.data)
        return Response(TeamDetailSerializer(team).data)

    def patch(self, request):
        team = update_my_team(request.user, request.data)
        return Response(TeamDetailSerializer(team).data)

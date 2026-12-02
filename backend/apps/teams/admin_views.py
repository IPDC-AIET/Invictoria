"""Admin-only views for global team and participant management."""

from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import status
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.permissions import IsAdmin

from .admin_services import (
    admin_add_participant,
    admin_delete_team,
    admin_remove_participant,
    admin_update_participant,
    admin_update_team,
    get_admin_team_detail,
    list_admin_participants,
)
from .serializers import (
    AdminParticipantCreateSerializer,
    AdminParticipantUpdateSerializer,
    AdminTeamUpdateSerializer,
)


class AdminTeamDetailView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(summary="Get full team details (ADMIN only)", tags=["Teams"])
    def get(self, request, pk):
        return Response(get_admin_team_detail(pk))

    @extend_schema(
        summary="Update team metadata, status, or volunteer assignment (ADMIN only)",
        tags=["Teams"],
        request=AdminTeamUpdateSerializer,
    )
    def patch(self, request, pk):
        serializer = AdminTeamUpdateSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        team = admin_update_team(pk, serializer.validated_data, request.user)
        from .admin_services import serialize_admin_team

        return Response(serialize_admin_team(team))

    @extend_schema(
        summary="Safely delete a team with no scores, verified payments, or certificates (ADMIN only)",
        tags=["Teams"],
        responses={204: OpenApiResponse(description="Team deleted")},
    )
    def delete(self, request, pk):
        force = request.query_params.get("force", "").strip().lower() in {"1", "true", "yes"}
        admin_delete_team(pk, request.user, force=force)
        return Response(status=status.HTTP_204_NO_CONTENT)


class AdminParticipantListCreateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(summary="List participants across all teams (ADMIN only)", tags=["Teams"])
    def get(self, request):
        participants = list_admin_participants(
            search=request.query_params.get("search", ""),
            team_id=request.query_params.get("team_id"),
            event_id=request.query_params.get("event_id"),
            approval_status=request.query_params.get("approval_status", ""),
            payment_status=request.query_params.get("payment_status", ""),
            role_in_team=request.query_params.get("role_in_team", ""),
        )
        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(participants, request, view=self)
        return paginator.get_paginated_response(page)

    @extend_schema(
        summary="Add a participant to any valid open team (ADMIN only)",
        tags=["Teams"],
        request=AdminParticipantCreateSerializer,
    )
    def post(self, request):
        serializer = AdminParticipantCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        participant = admin_add_participant(serializer.validated_data, request.user)
        return Response(participant, status=status.HTTP_201_CREATED)


class AdminParticipantDetailView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(
        summary="Update participant details or move open-slot team (ADMIN only)",
        tags=["Teams"],
        request=AdminParticipantUpdateSerializer,
    )
    def patch(self, request, user_id):
        serializer = AdminParticipantUpdateSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        participant = admin_update_participant(
            user_id, serializer.validated_data, request.user
        )
        return Response(participant)


class AdminTeamParticipantDeleteView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(
        summary="Remove a second member from a team (ADMIN only)",
        tags=["Teams"],
    )
    def delete(self, request, team_id, user_id):
        result = admin_remove_participant(team_id, user_id, request.user)
        return Response(result, status=status.HTTP_200_OK)

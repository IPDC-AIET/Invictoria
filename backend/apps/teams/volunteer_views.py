"""Volunteer-scoped views for dashboard, assigned teams, and participant CRUD."""

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.exceptions import Conflict
from apps.common.permissions import IsVolunteer
from apps.payments.services import PaymentStateError

from .models import TeamJoinRequest
from .serializers import (
    JoinRequestReviewSerializer,
    JoinRequestSerializer,
    VolunteerParticipantCreateSerializer,
    VolunteerParticipantUpdateSerializer,
    VolunteerTeamUpdateSerializer,
)
from .services import review_join_request
from .volunteer_services import (
    add_participant_to_assigned_team,
    delete_assigned_participant,
    get_assigned_team_or_403,
    get_volunteer_dashboard_data,
    get_volunteer_team_detail,
    list_volunteer_participants,
    list_volunteer_teams,
    update_assigned_participant,
    volunteer_update_team,
)


class VolunteerDashboardView(APIView):
    permission_classes = [IsAuthenticated, IsVolunteer]

    @extend_schema(
        summary="Get volunteer dashboard overview",
        tags=["Volunteer"],
        responses={200: OpenApiResponse(description="Scoped volunteer overview")},
    )
    def get(self, request):
        return Response(get_volunteer_dashboard_data(request.user))


class VolunteerTeamListView(APIView):
    permission_classes = [IsAuthenticated, IsVolunteer]

    @extend_schema(
        summary="List teams assigned to the authenticated volunteer",
        tags=["Volunteer"],
        responses={200: OpenApiResponse(description="Assigned teams")},
    )
    def get(self, request):
        teams = list_volunteer_teams(
            request.user,
            search=(request.query_params.get("search") or "").strip(),
            event_id=request.query_params.get("event_id"),
            status_filter=(request.query_params.get("status") or "").strip(),
        )
        return Response({"results": teams})


class VolunteerTeamDetailView(APIView):
    permission_classes = [IsAuthenticated, IsVolunteer]

    @extend_schema(
        summary="Get details for an assigned team",
        tags=["Volunteer"],
        responses={200: OpenApiResponse(description="Team details, participants, scores")},
    )
    def get(self, request, pk):
        return Response(get_volunteer_team_detail(pk, request.user))

    @extend_schema(
        summary="Update an assigned team's basic details",
        tags=["Volunteer"],
        request=VolunteerTeamUpdateSerializer,
        responses={200: OpenApiResponse(description="Updated team")},
    )
    def patch(self, request, pk):
        serializer = VolunteerTeamUpdateSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated = volunteer_update_team(pk, serializer.validated_data, request.user)
        return Response(updated)


class VolunteerParticipantListView(APIView):
    permission_classes = [IsAuthenticated, IsVolunteer]

    @extend_schema(
        summary="List participants across assigned teams",
        tags=["Volunteer"],
        responses={200: OpenApiResponse(description="Participants in assigned teams")},
    )
    def get(self, request):
        participants = list_volunteer_participants(
            request.user,
            team_id=request.query_params.get("team_id"),
            search=(request.query_params.get("search") or "").strip(),
            role_in_team=(request.query_params.get("role_in_team") or "").strip(),
            payment_status=(request.query_params.get("payment_status") or "").strip(),
        )
        return Response({"results": participants})


class VolunteerParticipantCreateView(APIView):
    permission_classes = [IsAuthenticated, IsVolunteer]
    serializer_class = VolunteerParticipantCreateSerializer

    @extend_schema(
        summary="Add a participant to an assigned team",
        tags=["Volunteer"],
        request=VolunteerParticipantCreateSerializer,
        responses={201: OpenApiResponse(description="Participant added")},
    )
    def post(self, request, team_id):
        serializer = VolunteerParticipantCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        participant = add_participant_to_assigned_team(
            team_id, serializer.validated_data, request.user
        )
        return Response(participant, status=status.HTTP_201_CREATED)


class VolunteerParticipantUpdateView(APIView):
    permission_classes = [IsAuthenticated, IsVolunteer]
    serializer_class = VolunteerParticipantUpdateSerializer

    @extend_schema(
        summary="Update a participant belonging to an assigned team",
        tags=["Volunteer"],
        request=VolunteerParticipantUpdateSerializer,
        responses={200: OpenApiResponse(description="Participant updated")},
    )
    def patch(self, request, user_id):
        serializer = VolunteerParticipantUpdateSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        participant = update_assigned_participant(
            user_id, serializer.validated_data, request.user
        )
        return Response(participant)


class VolunteerParticipantDeleteView(APIView):
    permission_classes = [IsAuthenticated, IsVolunteer]

    @extend_schema(
        summary="Remove a participant from an assigned team",
        tags=["Volunteer"],
        responses={200: OpenApiResponse(description="Participant removed")},
    )
    def delete(self, request, team_id, user_id):
        result = delete_assigned_participant(team_id, user_id, request.user)
        return Response(result)


class VolunteerJoinRequestReviewView(APIView):
    """Allow a volunteer to review join requests for teams assigned to them."""

    permission_classes = [IsAuthenticated, IsVolunteer]
    serializer_class = JoinRequestReviewSerializer

    @extend_schema(
        summary="Accept or reject a join request for an assigned team",
        tags=["Volunteer"],
        request=JoinRequestReviewSerializer,
        responses={200: JoinRequestSerializer},
    )
    def patch(self, request, pk):
        join_request = get_object_or_404(TeamJoinRequest, pk=pk)
        get_assigned_team_or_403(join_request.team_id, request.user)
        serializer = JoinRequestReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            join_request = review_join_request(
                join_request,
                serializer.validated_data["status"],
                request.user,
                serializer.validated_data.get("rejection_reason", ""),
            )
        except PaymentStateError as exc:
            raise Conflict(str(exc)) from exc
        return Response(JoinRequestSerializer(join_request).data)

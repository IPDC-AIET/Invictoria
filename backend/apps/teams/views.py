"""Team endpoints backed by the canonical leader/member_2 schema."""

from django.db.models import Q
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import status
from rest_framework.pagination import PageNumberPagination
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.exceptions import Conflict
from apps.common.permissions import IsAdmin, IsParticipant, is_admin, is_volunteer
from apps.payments.services import PaymentStateError

from .models import Team, TeamJoinRequest
from .serializers import (
    AdminJoinRequestSerializer,
    AdminTeamAssignmentSerializer,
    AdminTeamCreateSerializer,
    AdminTeamStatusSerializer,
    AdminVolunteerBulkAssignSerializer,
    JoinRequestByNameSerializer,
    JoinRequestCreateSerializer,
    JoinRequestReviewSerializer,
    JoinRequestSerializer,
    TeamDetailSerializer,
    TeamProfileUpdateSerializer,
    TeamRegistrationSerializer,
)
from .services import (
    admin_update_status,
    assign_volunteer,
    bulk_assign_volunteer,
    create_join_request,
    create_join_request_by_name,
    get_my_join_requests,
    get_my_team,
    register_team,
    review_join_request,
    update_my_team,
)


class TeamRegistrationView(APIView):
    permission_classes = [IsAuthenticated, IsParticipant]
    serializer_class = TeamRegistrationSerializer

    @extend_schema(
        summary="Register a 1–2 member team",
        tags=["Teams"],
        request=TeamRegistrationSerializer,
        responses={201: TeamDetailSerializer, 400: OpenApiResponse(description="Validation error")},
    )
    def post(self, request):
        serializer = TeamRegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            team = register_team(serializer.validated_data, request.user)
        except PaymentStateError as exc:
            raise Conflict(str(exc)) from exc
        return Response(TeamDetailSerializer(team).data, status=status.HTTP_201_CREATED)


class MyTeamDetailView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = TeamDetailSerializer

    def _team(self, request):
        event_id = request.query_params.get("event_id")
        return get_my_team(request.user, event_id)

    @extend_schema(summary="Get my team", tags=["Teams"], responses={200: TeamDetailSerializer})
    def get(self, request):
        return Response(TeamDetailSerializer(self._team(request)).data)

    def _update(self, request, partial):
        serializer = TeamProfileUpdateSerializer(data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        serializer.validated_data["event_id"] = request.query_params.get("event_id")
        if serializer.validated_data["event_id"] is None:
            serializer.validated_data.pop("event_id")
        team = update_my_team(request.user, serializer.validated_data)
        return Response(TeamDetailSerializer(team).data)

    @extend_schema(
        summary="Replace my team profile",
        tags=["Teams"],
        request=TeamProfileUpdateSerializer,
        responses={200: TeamDetailSerializer},
    )
    def put(self, request):
        return self._update(request, partial=False)

    @extend_schema(
        summary="Update my team profile",
        tags=["Teams"],
        request=TeamProfileUpdateSerializer,
        responses={200: TeamDetailSerializer},
    )
    def patch(self, request):
        return self._update(request, partial=True)


class AdminTeamListView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = TeamDetailSerializer

    @extend_schema(summary="List teams", tags=["Teams"], responses={200: TeamDetailSerializer(many=True)})
    def get(self, request):
        teams = Team.objects.select_related(
            "event", "leader", "member_2", "assigned_volunteer"
        ).all()
        status_filter = request.query_params.get("status")
        if status_filter:
            teams = teams.filter(approval_status=status_filter)
        event_id = request.query_params.get("event_id")
        if event_id:
            teams = teams.filter(event_id=event_id)
        volunteer_filter = (request.query_params.get("assigned_volunteer_id") or "").strip()
        if volunteer_filter:
            if volunteer_filter.lower() == "unassigned":
                teams = teams.filter(assigned_volunteer__isnull=True)
            else:
                teams = teams.filter(assigned_volunteer_id=volunteer_filter)
        search = (request.query_params.get("search") or "").strip()
        if search:
            search_q = (
                Q(name__icontains=search)
                | Q(institution__icontains=search)
                | Q(event__title__icontains=search)
                | Q(leader__full_name__icontains=search)
                | Q(leader__usn__icontains=search)
                | Q(leader__email__icontains=search)
                | Q(member_2__full_name__icontains=search)
                | Q(member_2__usn__icontains=search)
            )
            search_nodash = search.replace("-", "").lower()
            if 4 <= len(search_nodash) <= 32 and all(
                c in "0123456789abcdef" for c in search_nodash
            ):
                matching_ids = [
                    tid
                    for tid in teams.values_list("pk", flat=True)
                    if search_nodash in str(tid).replace("-", "").lower()
                ]
                if matching_ids:
                    search_q |= Q(pk__in=matching_ids)
            teams = teams.filter(search_q)
        paginator = PageNumberPagination()
        page = list(paginator.paginate_queryset(teams, request, view=self))
        from .admin_services import serialize_admin_team
        from .volunteer_services import _payment_maps, _score_maps

        member_pay_map, team_pay_map = _payment_maps(page)
        score_totals, score_counts = _score_maps(page)
        serialized = [
            serialize_admin_team(
                t, member_pay_map, team_pay_map, score_totals, score_counts
            )
            for t in page
        ]
        return paginator.get_paginated_response(serialized)

    @extend_schema(
        summary="Create a team (ADMIN only)",
        tags=["Teams"],
        request=AdminTeamCreateSerializer,
        responses={201: TeamDetailSerializer},
    )
    def post(self, request):
        from .admin_services import admin_create_team, serialize_admin_team

        serializer = AdminTeamCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        team = admin_create_team(serializer.validated_data, request.user)
        return Response(serialize_admin_team(team), status=status.HTTP_201_CREATED)


class AdminTeamStatusView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = AdminTeamStatusSerializer

    @extend_schema(
        summary="Approve or reject a team",
        tags=["Teams"],
        request=AdminTeamStatusSerializer,
        responses={200: TeamDetailSerializer},
    )
    def patch(self, request, pk):
        team = get_object_or_404(Team, pk=pk)
        serializer = AdminTeamStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        team = admin_update_status(team, serializer.validated_data["status"], request.user)
        return Response(TeamDetailSerializer(team).data)


class AdminTeamAssignmentView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = AdminTeamAssignmentSerializer

    @extend_schema(
        summary="Assign or unassign a volunteer for a team",
        tags=["Teams"],
        request=AdminTeamAssignmentSerializer,
        responses={200: TeamDetailSerializer},
    )
    def patch(self, request, pk):
        team = get_object_or_404(Team, pk=pk)
        serializer = AdminTeamAssignmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        team = assign_volunteer(team, serializer.validated_data["volunteer_id"], request.user)
        return Response(TeamDetailSerializer(team).data)


class AdminVolunteerBulkAssignView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = AdminVolunteerBulkAssignSerializer

    @extend_schema(
        summary="Assign or unassign multiple teams for a volunteer",
        tags=["Teams"],
        request=AdminVolunteerBulkAssignSerializer,
        responses={200: TeamDetailSerializer(many=True)},
    )
    def post(self, request, pk):
        serializer = AdminVolunteerBulkAssignSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        teams = bulk_assign_volunteer(
            pk,
            serializer.validated_data.get("assign_team_ids", []),
            serializer.validated_data.get("unassign_team_ids", []),
            request.user,
        )
        return Response(TeamDetailSerializer(teams, many=True).data)


class JoinRequestCreateView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = JoinRequestCreateSerializer

    @extend_schema(
        summary="Request to join a solo team",
        tags=["Teams"],
        request=JoinRequestCreateSerializer,
        responses={201: JoinRequestSerializer},
    )
    def post(self, request, team_id):
        serializer = JoinRequestCreateSerializer(
            data={**request.data, "team_id": str(team_id)}
        )
        serializer.is_valid(raise_exception=True)
        team = get_object_or_404(Team, pk=serializer.validated_data["team_id"])
        join_request = create_join_request(team, request.user)
        return Response(JoinRequestSerializer(join_request).data, status=status.HTTP_201_CREATED)


class JoinRequestByNameCreateView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = JoinRequestByNameSerializer

    @extend_schema(
        summary="Request to join a solo team by team name",
        tags=["Teams"],
        request=JoinRequestByNameSerializer,
        responses={201: JoinRequestSerializer},
    )
    def post(self, request):
        serializer = JoinRequestByNameSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        join_request = create_join_request_by_name(
            serializer.validated_data["team_name"],
            request.user,
            event_id=serializer.validated_data.get("event_id"),
        )
        return Response(JoinRequestSerializer(join_request).data, status=status.HTTP_201_CREATED)


class MyJoinRequestListView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = JoinRequestSerializer

    @extend_schema(
        summary="List my submitted team join requests",
        tags=["Teams"],
        responses={200: JoinRequestSerializer(many=True)},
    )
    def get(self, request):
        event_id = request.query_params.get("event_id")
        requests = get_my_join_requests(request.user, event_id=event_id)
        return Response(JoinRequestSerializer(requests, many=True).data)


class JoinRequestListView(APIView):
    permission_classes = [IsAuthenticated]
    serializer_class = JoinRequestSerializer

    @extend_schema(
        summary="List join requests for a team",
        tags=["Teams"],
        responses={200: JoinRequestSerializer(many=True)},
    )
    def get(self, request, team_id):
        team = get_object_or_404(Team, pk=team_id)
        if not (
            is_admin(request.user)
            or is_volunteer(request.user)
            or team.leader_id == request.user.pk
            or team.member_2_id == request.user.pk
        ):
            raise PermissionDenied("You may not view these join requests.")
        return Response(
            JoinRequestSerializer(team.join_requests.all(), many=True).data
        )


class AdminJoinRequestListView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = AdminJoinRequestSerializer

    @extend_schema(
        summary="List team join requests globally (ADMIN only)",
        tags=["Teams"],
        responses={200: AdminJoinRequestSerializer(many=True)},
    )
    def get(self, request):
        queryset = TeamJoinRequest.objects.select_related(
            "team",
            "team__event",
            "team__leader",
            "event",
            "requester",
            "reviewed_by_user",
        ).order_by("-created_at")

        status_filter = (request.query_params.get("status") or "").strip().upper()
        if status_filter in set(TeamJoinRequest.Status.values):
            queryset = queryset.filter(status=status_filter)

        event_id = (request.query_params.get("event_id") or "").strip()
        if event_id:
            queryset = queryset.filter(event_id=event_id)

        team_id = (request.query_params.get("team_id") or "").strip()
        if team_id:
            queryset = queryset.filter(team_id=team_id)

        search = (request.query_params.get("search") or "").strip()
        if search:
            queryset = queryset.filter(
                Q(team__name__icontains=search)
                | Q(team__institution__icontains=search)
                | Q(team__leader__full_name__icontains=search)
                | Q(requester__full_name__icontains=search)
                | Q(requester__email__icontains=search)
                | Q(requester__usn__icontains=search)
            )

        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)
        return paginator.get_paginated_response(
            AdminJoinRequestSerializer(page, many=True).data
        )


class JoinRequestReviewView(APIView):
    """Allow a solo team's leader to accept or reject a join request."""

    permission_classes = [IsAuthenticated]
    serializer_class = JoinRequestReviewSerializer

    @extend_schema(
        summary="Accept or reject a join request as team leader",
        tags=["Teams"],
        request=JoinRequestReviewSerializer,
        responses={200: JoinRequestSerializer},
    )
    def patch(self, request, pk):
        join_request = get_object_or_404(TeamJoinRequest, pk=pk)
        if join_request.team.leader_id != request.user.pk:
            raise PermissionDenied("Only the team leader may review this join request.")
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


class AdminJoinRequestReviewView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]
    serializer_class = JoinRequestReviewSerializer

    @extend_schema(
        summary="Accept or reject a join request (administrator only)",
        tags=["Teams"],
        request=JoinRequestReviewSerializer,
        responses={200: JoinRequestSerializer},
    )
    def patch(self, request, pk):
        join_request = get_object_or_404(TeamJoinRequest, pk=pk)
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

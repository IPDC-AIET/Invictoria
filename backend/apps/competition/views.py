from django.shortcuts import get_object_or_404
from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.permissions import IsAdmin

from .models import Round
from .permissions import IsEligibleTeamOrAdmin
from .serializers import (
    AdminRoundSerializer,
    RoundPublicSerializer,
    RoundWriteSerializer,
)


class CurrentCompetitionView(APIView):
    permission_classes = [IsAuthenticated, IsEligibleTeamOrAdmin]

    @extend_schema(
        summary="Get current competition",
        tags=["Competition"],
        responses={
            200: OpenApiResponse(description="Current competition payload"),
            401: OpenApiResponse(description="Unauthorized"),
            403: OpenApiResponse(description="Forbidden"),
            404: OpenApiResponse(description="Events endpoint unavailable"),
        },
    )
    def get(self, request):
        # TODO: Keep only if the lead approves an events table.
        return Response(
            {"detail": "Events endpoint is not available until the events table is approved."},
            status=status.HTTP_404_NOT_FOUND,
        )


class RoundListView(APIView):
    permission_classes = [IsAuthenticated, IsEligibleTeamOrAdmin]

    @extend_schema(
        summary="List rounds",
        tags=["Competition"],
        responses={
            200: OpenApiResponse(
                response=AdminRoundSerializer(many=True),
                description="Admins receive all rounds; team users receive published rounds only.",
            ),
            401: OpenApiResponse(description="Unauthorized"),
            403: OpenApiResponse(description="Forbidden"),
            404: OpenApiResponse(description="Not found"),
        },
    )
    def get(self, request):
        rounds = Round.objects.order_by("sequence")
        if getattr(request.user, "role", None) == "ADMIN":
            return Response(AdminRoundSerializer(rounds, many=True).data)
        rounds = rounds.filter(status=Round.Status.PUBLISHED)
        return Response(RoundPublicSerializer(rounds, many=True).data)


class AdminRoundCreateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(
        summary="Create round",
        tags=["Competition"],
        request=RoundWriteSerializer,
        responses={
            201: RoundWriteSerializer,
            400: OpenApiResponse(description="Validation error"),
            401: OpenApiResponse(description="Unauthorized"),
            403: OpenApiResponse(description="Forbidden"),
            404: OpenApiResponse(description="Not found"),
        },
    )
    def post(self, request):
        serializer = RoundWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class AdminRoundUpdateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    @extend_schema(
        summary="Update round",
        tags=["Competition"],
        request=RoundWriteSerializer,
        responses={
            200: RoundWriteSerializer,
            400: OpenApiResponse(description="Validation error"),
            401: OpenApiResponse(description="Unauthorized"),
            403: OpenApiResponse(description="Forbidden"),
            404: OpenApiResponse(description="Not found"),
        },
    )
    def patch(self, request, pk):
        round_obj = get_object_or_404(Round, pk=pk)
        serializer = RoundWriteSerializer(round_obj, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

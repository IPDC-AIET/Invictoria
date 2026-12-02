"""Admin dashboard summary and activity endpoints."""

from django.db.models import Count, Q, Sum
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.announcements.models import Announcement
from apps.common.models import AuditLog
from apps.common.permissions import IsAdmin
from apps.competition.models import Event
from apps.payments.models import MemberPayment
from apps.teams.models import Team
from apps.users.admin_models import Admin
from apps.users.models import User


def _format_money_paise(paise: int) -> str:
    rupees = paise / 100
    if rupees >= 100000:
        return f"₹{rupees / 100000:.1f}L"
    if rupees >= 1000:
        return f"₹{rupees / 1000:.1f}K"
    return f"₹{rupees:.0f}"


def _relative_time(dt):
    if not dt:
        return ""
    delta = timezone.now() - dt
    seconds = int(delta.total_seconds())
    if seconds < 60:
        return "just now"
    minutes = seconds // 60
    if minutes < 60:
        return f"{minutes} min ago"
    hours = minutes // 60
    if hours < 24:
        return f"{hours} hr ago"
    days = hours // 24
    if days == 1:
        return "Yesterday"
    return f"{days} days ago"


ACTION_LABELS = {
    "PAYMENT_PROOF_SUBMITTED": ("Payment proof submitted", "info"),
    "PAYMENT_VERIFIED": ("Payment proof approved", "success"),
    "PAYMENT_REJECTED": ("Payment proof rejected", "danger"),
    "TEAM_CREATED": ("New team registered", "success"),
    "TEAM_UPDATED": ("Team details updated", "warning"),
    "TEAM_APPROVAL_CHANGED": ("Team status updated", "info"),
    "ANNOUNCEMENT_CREATED": ("Announcement published", "info"),
    "ANNOUNCEMENT_UPDATED": ("Announcement updated", "warning"),
    "VOLUNTEER_ASSIGNED": ("Volunteer assigned", "info"),
    "VOLUNTEER_UNASSIGNED": ("Volunteer unassigned", "warning"),
    "JOIN_REQUEST_CREATED": ("Join request received", "info"),
    "JOIN_REQUEST_REVIEWED": ("Join request reviewed", "info"),
    "ROLE_PROMOTION": ("User role updated", "info"),
    "PARTICIPANT_ADDED": ("Participant added", "success"),
    "PARTICIPANT_UPDATED": ("Participant updated", "info"),
    "PARTICIPANT_REMOVED": ("Participant removed", "warning"),
    "SCORE_CREATED": ("Score recorded", "success"),
    "SCORE_UPDATED": ("Score updated", "info"),
}


def _actor_name(log: AuditLog) -> str:
    if log.actor_admin_id:
        admin = Admin.objects.filter(pk=log.actor_admin_id).only("full_name", "email").first()
        return admin.full_name if admin else "Admin"
    if log.actor_user_id:
        user = User.objects.filter(pk=log.actor_user_id).only("full_name", "email").first()
        return user.full_name if user else "User"
    return "System"


def _target_name(log: AuditLog) -> str:
    if log.target_team_id:
        team = Team.objects.filter(pk=log.target_team_id).only("name").first()
        if team:
            return team.name
    if log.target_user_id:
        user = User.objects.filter(pk=log.target_user_id).only("full_name").first()
        if user:
            return user.full_name
    return ""


def _activity_detail(log: AuditLog) -> str:
    target = _target_name(log)
    changes = log.changes_json or {}
    reason = changes.get("reason")
    status = changes.get("status") or changes.get("approval_status")
    title = changes.get("title")
    bits = [b for b in [target, title, status, reason] if b]
    return " · ".join(str(b) for b in bits) if bits else _actor_name(log)


class AdminDashboardSummaryView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        payments_pending = MemberPayment.objects.filter(status=MemberPayment.Status.SUBMITTED).count()
        teams_pending = Team.objects.filter(approval_status=Team.ApprovalStatus.PENDING).count()
        verified_revenue_paise = (
            MemberPayment.objects.filter(status=MemberPayment.Status.VERIFIED).aggregate(total=Sum("amount_paise"))["total"]
            or 0
        )
        published_events = Event.objects.count()

        payments_today = MemberPayment.objects.filter(
            status=MemberPayment.Status.SUBMITTED, submitted_at__date=timezone.localdate()
        ).count()

        return Response(
            {
                "stats": {
                    "payments_to_review": payments_pending,
                    "payments_uploaded_today": payments_today,
                    "teams_awaiting_approval": teams_pending,
                    "confirmed_revenue_paise": verified_revenue_paise,
                    "confirmed_revenue_display": _format_money_paise(verified_revenue_paise),
                    "published_events": published_events,
                }
            }
        )


class AdminActivityView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        limit = min(int(request.query_params.get("limit", 10)), 50)
        logs = AuditLog.objects.order_by("-created_at")[:limit]
        items = []
        for log in logs:
            label, tone = ACTION_LABELS.get(log.action, (log.action.replace("_", " ").title(), "neutral"))
            items.append(
                {
                    "id": str(log.id),
                    "action": log.action,
                    "title": label,
                    "detail": _activity_detail(log),
                    "time": _relative_time(log.created_at),
                    "created_at": log.created_at.isoformat() if log.created_at else None,
                    "tone": tone,
                    "actor": _actor_name(log),
                }
            )
        return Response({"results": items})

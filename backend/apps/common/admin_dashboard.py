"""Admin dashboard summary and activity endpoints."""

from django.db.models import Q, Sum
from django.utils import timezone
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.models import AuditLog, Certificate
from apps.common.permissions import IsAdmin
from apps.competition.models import Event, Match, Round, Topic
from apps.payments.models import MemberPayment
from apps.scores.models import Score
from apps.teams.models import Team, TeamJoinRequest
from apps.users.admin_models import Admin
from apps.users.models import User

SENSITIVE_KEY_PARTS = ("password", "token", "secret", "credential", "hash")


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
    "PAYMENT_CONFIG_UPDATED": ("Payment config updated", "info"),
    "TEAM_CREATED": ("New team registered", "success"),
    "TEAM_UPDATED": ("Team details updated", "warning"),
    "TEAM_APPROVAL_CHANGED": ("Team status updated", "info"),
    "TEAM_DELETED": ("Team deleted", "danger"),
    "ANNOUNCEMENT_CREATED": ("Announcement created", "info"),
    "ANNOUNCEMENT_UPDATED": ("Announcement updated", "warning"),
    "ANNOUNCEMENT_DELETED": ("Draft announcement deleted", "danger"),
    "VOLUNTEER_ASSIGNED": ("Volunteer assigned", "info"),
    "VOLUNTEER_UNASSIGNED": ("Volunteer unassigned", "warning"),
    "JOIN_REQUEST_CREATED": ("Join request received", "info"),
    "JOIN_REQUEST_REVIEWED": ("Join request reviewed", "info"),
    "ROLE_PROMOTION": ("User role updated", "info"),
    "USER_CREATED": ("User created", "success"),
    "USER_UPDATED": ("User updated", "info"),
    "USER_STATUS_CHANGED": ("User status updated", "warning"),
    "USER_DELETED": ("User deleted", "danger"),
    "ADMIN_CREATED": ("Admin account created", "success"),
    "ADMIN_UPDATED": ("Admin account updated", "warning"),
    "PARTICIPANT_ADDED": ("Participant added", "success"),
    "PARTICIPANT_UPDATED": ("Participant updated", "info"),
    "PARTICIPANT_REMOVED": ("Participant removed", "warning"),
    "EVENT_CREATED": ("Event created", "success"),
    "EVENT_UPDATED": ("Event updated", "info"),
    "EVENT_DELETED": ("Draft event deleted", "danger"),
    "TOPIC_CREATED": ("Topic created", "success"),
    "TOPIC_UPDATED": ("Topic updated", "info"),
    "TOPIC_DELETED": ("Topic deleted", "danger"),
    "ROUND_CREATED": ("Round created", "success"),
    "ROUND_UPDATED": ("Round updated", "info"),
    "ROUND_DELETED": ("Draft round deleted", "danger"),
    "ROUND_CRITERION_CREATED": ("Round criterion added", "success"),
    "ROUND_CRITERION_UPDATED": ("Round criterion updated", "info"),
    "ROUND_CRITERION_DELETED": ("Round criterion deleted", "danger"),
    "MATCH_CREATED": ("Match scheduled", "success"),
    "MATCH_UPDATED": ("Match updated", "info"),
    "MATCH_DELETED": ("Match deleted", "danger"),
    "SCORE_CREATED": ("Score recorded", "success"),
    "SCORE_UPDATED": ("Score updated", "info"),
    "SCORE_DELETED": ("Score deleted", "danger"),
    "CERTIFICATE_ISSUED": ("Certificate issued", "success"),
}


def _sanitize_changes(value):
    if isinstance(value, dict):
        cleaned = {}
        for k, v in value.items():
            key_lower = str(k).lower()
            if any(part in key_lower for part in SENSITIVE_KEY_PARTS):
                continue
            cleaned[k] = _sanitize_changes(v)
        return cleaned
    if isinstance(value, list):
        return [_sanitize_changes(item) for item in value]
    return value


def _actor_info(log: AuditLog):
    if log.actor_admin_id:
        admin = Admin.objects.filter(pk=log.actor_admin_id).only("full_name", "email", "role").first()
        if admin:
            return (admin.full_name or admin.email), admin.role
        return "Super Admin", "SUPER_ADMIN"
    if log.actor_user_id:
        user = User.objects.filter(pk=log.actor_user_id).only("full_name", "email", "role").first()
        if user:
            return (user.full_name or user.email), user.role
        return "User", "USER"
    return "System", "SYSTEM"


def _actor_name(log: AuditLog) -> str:
    return _actor_info(log)[0]


def _changes_dict(log: AuditLog) -> dict:
    return log.changes_json if isinstance(log.changes_json, dict) else {}


def _target_name(log: AuditLog) -> str:
    if log.target_team_id:
        team = Team.objects.filter(pk=log.target_team_id).only("name").first()
        if team:
            return team.name
    if log.target_user_id:
        user = User.objects.filter(pk=log.target_user_id).only("full_name", "email").first()
        if user:
            return user.full_name or user.email
    changes = _changes_dict(log)
    return str(changes.get("name") or changes.get("title") or changes.get("email") or "")


def _entity_meta(log: AuditLog):
    changes = _changes_dict(log)
    if log.target_team_id:
        return "TEAM", str(log.target_team_id), _target_name(log) or str(log.target_team_id)[:8]
    if log.target_user_id:
        return "USER", str(log.target_user_id), _target_name(log) or str(log.target_user_id)[:8]
    if log.action.startswith("ANNOUNCEMENT_") or "announcement_id" in changes:
        return "ANNOUNCEMENT", str(changes.get("announcement_id") or ""), str(changes.get("title") or "Announcement")
    if log.action == "PAYMENT_CONFIG_UPDATED" or "payment_config_id" in changes:
        return "PAYMENT_CONFIG", str(changes.get("payment_config_id") or ""), "Payment Configuration"
    if log.action.startswith("TOPIC_") or "topic_id" in changes:
        return "TOPIC", str(changes.get("topic_id") or ""), str(changes.get("title") or "Topic")
    if log.action.startswith("MATCH_") or "match_id" in changes:
        return "MATCH", str(changes.get("match_id") or ""), "Match"
    if log.action.startswith("CERTIFICATE_") or "certificate_id" in changes:
        return "CERTIFICATE", str(changes.get("certificate_id") or ""), "Certificate"
    if "score_id" in changes:
        return "SCORE", str(changes["score_id"]), str(changes.get("criterion") or "Score")
    if "event_id" in changes:
        return "EVENT", str(changes["event_id"]), str(changes.get("title") or "Event")
    if "round_id" in changes:
        return "ROUND", str(changes["round_id"]), "Round"
    if "admin_id" in changes:
        return "SUPER_ADMIN", str(changes["admin_id"]), str(changes.get("email") or "Super Admin")
    return "SYSTEM", "", _target_name(log) or "Platform"


def _activity_detail(log: AuditLog) -> str:
    target = _target_name(log)
    sanitized = _sanitize_changes(_changes_dict(log))
    changes = sanitized if isinstance(sanitized, dict) else {}
    reason = changes.get("reason")
    status = changes.get("status") or changes.get("approval_status") or changes.get("role")
    title = changes.get("title")
    points = changes.get("points")
    bits = [b for b in [target, title, status, f"pts: {points}" if points is not None else None, reason] if b]
    return " · ".join(str(b) for b in bits) if bits else _actor_name(log)


def _serialize_audit_item(log: AuditLog):
    label, tone = ACTION_LABELS.get(
        log.action, (log.action.replace("_", " ").title(), "neutral")
    )
    actor_name, actor_role = _actor_info(log)
    entity_type, entity_id, entity_label = _entity_meta(log)
    return {
        "id": str(log.id),
        "action": log.action,
        "title": label,
        "detail": _activity_detail(log),
        "time": _relative_time(log.created_at),
        "created_at": log.created_at.isoformat() if log.created_at else None,
        "tone": tone,
        "actor": actor_name,
        "actor_role": actor_role,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "entity_label": entity_label,
        "changes": _sanitize_changes(log.changes_json or {}),
    }


class AdminDashboardSummaryView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        total_users = User.objects.count()
        active_users = User.objects.filter(is_active=True).count()
        total_volunteers = User.objects.filter(role=User.Role.VOLUNTEER).count()
        active_volunteers = User.objects.filter(
            role=User.Role.VOLUNTEER, is_active=True
        ).count()

        teams = list(
            Team.objects.select_related("event", "leader", "member_2", "assigned_volunteer")
            .order_by("-created_at")
        )
        total_teams = len(teams)
        active_teams = sum(1 for t in teams if t.approval_status == Team.ApprovalStatus.APPROVED)
        teams_pending = sum(1 for t in teams if t.approval_status == Team.ApprovalStatus.PENDING)
        teams_rejected = sum(1 for t in teams if t.approval_status == Team.ApprovalStatus.REJECTED)
        total_participants = sum(t.team_size for t in teams)
        assigned_teams_count = sum(1 for t in teams if t.assigned_volunteer_id is not None)
        unassigned_teams_count = total_teams - assigned_teams_count

        events = list(Event.objects.all().order_by("is_completed", "-starts_at", "-created_at"))
        total_events = len(events)
        active_events = sum(1 for e in events if not e.is_completed)
        completed_events = total_events - active_events

        rounds = list(Round.objects.all())
        total_rounds = len(rounds)
        published_rounds = sum(1 for r in rounds if r.status == Round.Status.PUBLISHED)
        open_scoring_rounds = sum(1 for r in rounds if r.is_scoring_open)

        total_scores_recorded = Score.objects.count()
        total_topics = Topic.objects.count()
        published_topics = Topic.objects.filter(status=Topic.Status.PUBLISHED).count()
        total_matches = Match.objects.count()
        total_certificates = Certificate.objects.count()
        pending_join_requests = TeamJoinRequest.objects.filter(
            status=TeamJoinRequest.Status.PENDING
        ).count()

        payments_pending = MemberPayment.objects.filter(
            status=MemberPayment.Status.SUBMITTED
        ).count()
        payments_verified = MemberPayment.objects.filter(
            status=MemberPayment.Status.VERIFIED
        ).count()
        payments_rejected = MemberPayment.objects.filter(
            status=MemberPayment.Status.REJECTED
        ).count()
        verified_revenue_paise = (
            MemberPayment.objects.filter(status=MemberPayment.Status.VERIFIED).aggregate(
                total=Sum("amount_paise")
            )["total"]
            or 0
        )
        payments_today = MemberPayment.objects.filter(
            status=MemberPayment.Status.SUBMITTED, submitted_at__date=timezone.localdate()
        ).count()

        recent_registrations = [
            {
                "id": str(u.pk),
                "full_name": u.full_name,
                "email": u.email,
                "usn": u.usn,
                "department": u.department,
                "role": u.role,
                "is_active": u.is_active,
                "created_at": u.created_at.isoformat() if u.created_at else None,
            }
            for u in User.objects.order_by("-created_at")[:8]
        ]

        recent_teams = [
            {
                "id": str(t.pk),
                "name": t.name,
                "institution": t.institution,
                "team_size": t.team_size,
                "approval_status": t.approval_status,
                "event_title": t.event.title if t.event else None,
                "assigned_volunteer_name": (
                    t.assigned_volunteer.full_name if t.assigned_volunteer else None
                ),
                "created_at": t.created_at.isoformat() if t.created_at else None,
            }
            for t in teams[:8]
        ]

        volunteers = User.objects.filter(role=User.Role.VOLUNTEER).order_by("full_name")
        volunteer_activity = []
        for vol in volunteers[:10]:
            vol_teams = [t for t in teams if t.assigned_volunteer_id == vol.pk]
            volunteer_activity.append(
                {
                    "id": str(vol.pk),
                    "identifier": str(vol.pk).split("-")[0].upper(),
                    "full_name": vol.full_name,
                    "email": vol.email,
                    "is_active": vol.is_active,
                    "assigned_teams_count": len(vol_teams),
                    "updated_at": vol.updated_at.isoformat() if vol.updated_at else None,
                }
            )

        event_progress = []
        for ev in events[:8]:
            ev_teams = [t for t in teams if t.event_id == ev.pk]
            ev_rounds = [r for r in rounds if r.event_id == ev.pk]
            ev_scores_count = Score.objects.filter(round__event_id=ev.pk).count()
            event_progress.append(
                {
                    "id": str(ev.pk),
                    "title": ev.title,
                    "venue": ev.venue,
                    "is_completed": ev.is_completed,
                    "starts_at": ev.starts_at.isoformat() if ev.starts_at else None,
                    "ends_at": ev.ends_at.isoformat() if ev.ends_at else None,
                    "teams_count": len(ev_teams),
                    "approved_teams_count": sum(
                        1
                        for t in ev_teams
                        if t.approval_status == Team.ApprovalStatus.APPROVED
                    ),
                    "participants_count": sum(t.team_size for t in ev_teams),
                    "rounds_count": len(ev_rounds),
                    "published_rounds_count": sum(
                        1 for r in ev_rounds if r.status == Round.Status.PUBLISHED
                    ),
                    "scores_count": ev_scores_count,
                }
            )

        recent_scores_qs = (
            Score.objects.select_related(
                "team", "round", "criterion", "updated_by_user", "updated_by_admin", "awarded_by"
            )
            .order_by("-updated_at")[:8]
        )
        recent_scores = []
        for s in recent_scores_qs:
            if s.updated_by_user:
                updater = s.updated_by_user.full_name
            elif s.updated_by_admin:
                updater = s.updated_by_admin.full_name or s.updated_by_admin.email
            elif s.awarded_by:
                updater = s.awarded_by.full_name or s.awarded_by.email
            else:
                updater = "System"
            recent_scores.append(
                {
                    "id": str(s.pk),
                    "team_id": str(s.team_id),
                    "team_name": s.team.name if s.team else "Team",
                    "round_name": s.round.name if s.round else "Round",
                    "criterion_label": s.criterion.label if s.criterion else "Criterion",
                    "max_score": float(s.criterion.max_score) if s.criterion else None,
                    "points": float(s.points),
                    "updated_by_name": updater,
                    "updated_at": s.updated_at.isoformat() if s.updated_at else None,
                }
            )

        return Response(
            {
                "stats": {
                    "total_users": total_users,
                    "active_users": active_users,
                    "total_volunteers": total_volunteers,
                    "active_volunteers": active_volunteers,
                    "total_teams": total_teams,
                    "active_teams": active_teams,
                    "teams_awaiting_approval": teams_pending,
                    "teams_rejected": teams_rejected,
                    "assigned_teams": assigned_teams_count,
                    "unassigned_teams": unassigned_teams_count,
                    "total_participants": total_participants,
                    "total_events": total_events,
                    "active_events": active_events,
                    "completed_events": completed_events,
                    "published_events": total_events,
                    "total_rounds": total_rounds,
                    "published_rounds": published_rounds,
                    "draft_rounds": total_rounds - published_rounds,
                    "open_scoring_rounds": open_scoring_rounds,
                    "total_scores_recorded": total_scores_recorded,
                    "total_topics": total_topics,
                    "published_topics": published_topics,
                    "total_matches": total_matches,
                    "total_certificates": total_certificates,
                    "pending_join_requests": pending_join_requests,
                    "pending_incomplete_activities": (
                        teams_pending
                        + payments_pending
                        + pending_join_requests
                        + (total_rounds - published_rounds)
                        + active_events
                    ),
                    "payments_to_review": payments_pending,
                    "payments_uploaded_today": payments_today,
                    "payments_verified": payments_verified,
                    "payments_rejected": payments_rejected,
                    "confirmed_revenue_paise": verified_revenue_paise,
                    "confirmed_revenue_display": _format_money_paise(verified_revenue_paise),
                },
                "recent_registrations": recent_registrations,
                "team_overview": {
                    "assigned_teams": assigned_teams_count,
                    "unassigned_teams": unassigned_teams_count,
                    "recent_teams": recent_teams,
                },
                "volunteer_activity": volunteer_activity,
                "event_progress": event_progress,
                "recent_scores": recent_scores,
            }
        )


class AdminActivityView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        queryset = AuditLog.objects.all().order_by("-created_at")

        action_filter = (request.query_params.get("action") or "").strip().upper()
        if action_filter:
            queryset = queryset.filter(action=action_filter)

        entity_filter = (request.query_params.get("entity_type") or "").strip().upper()
        if entity_filter == "TEAM":
            queryset = queryset.filter(
                Q(target_team_id__isnull=False) | Q(action__startswith="TEAM_")
            )
        elif entity_filter == "USER":
            queryset = queryset.filter(
                Q(target_user_id__isnull=False)
                | Q(action__startswith="USER_")
                | Q(action="ROLE_PROMOTION")
            )
        elif entity_filter == "SCORE":
            queryset = queryset.filter(action__startswith="SCORE_")
        elif entity_filter == "EVENT":
            queryset = queryset.filter(
                Q(action__startswith="EVENT_") | Q(action__startswith="ROUND_")
            )
        elif entity_filter == "PAYMENT":
            queryset = queryset.filter(action__startswith="PAYMENT_").exclude(
                action="PAYMENT_CONFIG_UPDATED"
            )
        elif entity_filter == "PAYMENT_CONFIG":
            queryset = queryset.filter(action="PAYMENT_CONFIG_UPDATED")
        elif entity_filter == "ANNOUNCEMENT":
            queryset = queryset.filter(action__startswith="ANNOUNCEMENT_")
        elif entity_filter == "TOPIC":
            queryset = queryset.filter(action__startswith="TOPIC_")
        elif entity_filter == "MATCH":
            queryset = queryset.filter(action__startswith="MATCH_")
        elif entity_filter == "CERTIFICATE":
            queryset = queryset.filter(action__startswith="CERTIFICATE_")

        actor_filter = (request.query_params.get("actor") or "").strip().lower()
        if actor_filter:
            matching_admin_ids = list(
                Admin.objects.filter(
                    Q(full_name__icontains=actor_filter) | Q(email__icontains=actor_filter)
                ).values_list("pk", flat=True)
            )
            matching_user_ids = list(
                User.objects.filter(
                    Q(full_name__icontains=actor_filter) | Q(email__icontains=actor_filter)
                ).values_list("pk", flat=True)
            )
            actor_q = Q(actor_admin_id__in=matching_admin_ids) | Q(
                actor_user_id__in=matching_user_ids
            )
            if actor_filter in "system":
                actor_q |= Q(actor_admin_id__isnull=True, actor_user_id__isnull=True)
            queryset = queryset.filter(actor_q)

        search = (request.query_params.get("search") or "").strip().lower()

        if "page" in request.query_params:
            paginator = PageNumberPagination()
            if search:
                items = [
                    item
                    for item in (_serialize_audit_item(log) for log in queryset[:500])
                    if search
                    in f"{item['title']} {item['detail']} {item['actor']} {item['entity_label']} {item['action']}".lower()
                ]
                page = paginator.paginate_queryset(items, request, view=self)
                return Response(
                    {
                        "count": paginator.page.paginator.count,
                        "next": paginator.get_next_link(),
                        "previous": paginator.get_previous_link(),
                        "results": list(page),
                        "available_actions": sorted(ACTION_LABELS.keys()),
                    }
                )
            page = paginator.paginate_queryset(queryset, request, view=self)
            items = [_serialize_audit_item(log) for log in page]
            return Response(
                {
                    "count": paginator.page.paginator.count,
                    "next": paginator.get_next_link(),
                    "previous": paginator.get_previous_link(),
                    "results": items,
                    "available_actions": sorted(ACTION_LABELS.keys()),
                }
            )

        raw_limit = request.query_params.get("limit", 25)
        try:
            limit = max(1, min(int(raw_limit), 100))
        except (TypeError, ValueError):
            limit = 25
        raw_logs = list(queryset[:limit] if not search else queryset[:200])
        items = [_serialize_audit_item(log) for log in raw_logs]
        if search:
            items = [
                i
                for i in items
                if search in f"{i['title']} {i['detail']} {i['actor']} {i['entity_label']} {i['action']}".lower()
            ]
        items = items[:limit]
        return Response(
            {
                "count": len(items),
                "results": items,
                "available_actions": sorted(ACTION_LABELS.keys()),
            }
        )

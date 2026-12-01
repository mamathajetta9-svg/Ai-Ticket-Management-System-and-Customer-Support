
from django.contrib.auth import get_user_model
from django.db.models import Count
from django.utils import timezone

from apps.tickets.models import Ticket


User = get_user_model()


def get_admin_analytics():
    """Return summary statistics for the admin dashboard."""

    total_tickets = Ticket.objects.count()

    tickets_by_status = list(
        Ticket.objects.values("status")
        .annotate(count=Count("id"))
        .order_by("status")
    )

    tickets_by_priority = list(
        Ticket.objects.values("priority")
        .annotate(count=Count("id"))
        .order_by("priority")
    )

    tickets_by_category = list(
        Ticket.objects.values("category")
        .annotate(count=Count("id"))
        .order_by("category")
    )

    total_customers = User.objects.filter(
        role=User.Role.CUSTOMER
    ).count()

    total_agents = User.objects.filter(
        role=User.Role.AGENT
    ).count()

    total_admins = User.objects.filter(
        role=User.Role.ADMIN
    ).count()

    resolved_tickets = Ticket.objects.filter(
        status=Ticket.Status.RESOLVED
    ).count()

    closed_tickets = Ticket.objects.filter(
        status=Ticket.Status.CLOSED
    ).count()

    completed_tickets = resolved_tickets + closed_tickets

    resolution_rate = (
        round((completed_tickets / total_tickets) * 100, 2)
        if total_tickets
        else 0
    )

    today = timezone.localdate()

    tickets_created_today = Ticket.objects.filter(
        created_at__date=today
    ).count()

    return {
        "total_tickets": total_tickets,
        "tickets_by_status": tickets_by_status,
        "tickets_by_priority": tickets_by_priority,
        "tickets_by_category": tickets_by_category,
        "total_customers": total_customers,
        "total_agents": total_agents,
        "total_admins": total_admins,
        "resolved_tickets": resolved_tickets,
        "closed_tickets": closed_tickets,
        "completed_tickets": completed_tickets,
        "resolution_rate": resolution_rate,
        "tickets_created_today": tickets_created_today,
    }

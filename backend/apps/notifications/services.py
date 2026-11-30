
from .models import Notification


def notify_ticket_created(ticket):
    customer = ticket.complaint.customer
    agent = ticket.created_by_agent

    Notification.objects.create(
        recipient=customer,
        ticket=ticket,
        notification_type=Notification.NotificationType.TICKET_CREATED,
        message=f"Your ticket {ticket.ticket_number} has been created.",
    )

    Notification.objects.create(
        recipient=agent,
        ticket=ticket,
        notification_type=Notification.NotificationType.TICKET_CREATED,
        message=f"You created ticket {ticket.ticket_number}.",
    )


def notify_ticket_status_updated(ticket):
    customer = ticket.complaint.customer
    agent = ticket.created_by_agent

    if ticket.status == "RESOLVED":
        notification_type = Notification.NotificationType.TICKET_RESOLVED
        message = f"Your ticket {ticket.ticket_number} has been resolved."
    else:
        notification_type = Notification.NotificationType.STATUS_UPDATED
        message = (
            f"Your ticket {ticket.ticket_number} status "
            f"has changed to {ticket.status}."
        )

    Notification.objects.create(
        recipient=customer,
        ticket=ticket,
        notification_type=notification_type,
        message=message,
    )

    Notification.objects.create(
        recipient=agent,
        ticket=ticket,
        notification_type=notification_type,
        message=(
            f"Ticket {ticket.ticket_number} status "
            f"has changed to {ticket.status}."
        ),
    )
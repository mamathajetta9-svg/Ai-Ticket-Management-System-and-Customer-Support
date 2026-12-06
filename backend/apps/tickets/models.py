
import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone


class Complaint(models.Model):
    """A complaint submitted by a customer."""

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="complaints",
    )
    subject = models.CharField(max_length=200)
    description = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Complaint #{self.id} - {self.subject}"


class Ticket(models.Model):
    """A support ticket created by an agent from a customer complaint."""

    class Category(models.TextChoices):
        ACCOUNT_ACCESS = "ACCOUNT_ACCESS", "Account Access"
        TECHNICAL_ISSUE = "TECHNICAL_ISSUE", "Technical Issue"
        PAYMENT_BILLING = "PAYMENT_BILLING", "Payment & Billing"
        SERVICE_REQUEST = "SERVICE_REQUEST", "Service Request"
        SECURITY_FRAUD = "SECURITY_FRAUD", "Security & Fraud"
        GENERAL = "GENERAL", "General"

    class Priority(models.TextChoices):
        LOW = "LOW", "Low"
        MEDIUM = "MEDIUM", "Medium"
        HIGH = "HIGH", "High"
        URGENT = "URGENT", "Urgent"

    class Status(models.TextChoices):
        OPEN = "OPEN", "Open"
        IN_PROGRESS = "IN_PROGRESS", "In Progress"
        RESOLVED = "RESOLVED", "Resolved"
        CLOSED = "CLOSED", "Closed"

    CATEGORY_CODES = {
        "ACCOUNT_ACCESS": "ACC",
        "TECHNICAL_ISSUE": "TECH",
        "PAYMENT_BILLING": "BILL",
        "SERVICE_REQUEST": "SERV",
        "SECURITY_FRAUD": "SEC",
        "GENERAL": "GEN",
    }

    complaint = models.OneToOneField(
        Complaint,
        on_delete=models.CASCADE,
        related_name="ticket",
    )

    ticket_number = models.CharField(
        max_length=40,
        unique=True,
        editable=False,
    )

    category = models.CharField(
        max_length=30,
        choices=Category.choices,
        default=Category.GENERAL,
    )

    created_by_agent = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="created_tickets",
    )

    priority = models.CharField(
        max_length=10,
        choices=Priority.choices,
        default=Priority.MEDIUM,
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.OPEN,
    )

    resolution_notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.ticket_number:
            date_part = timezone.now().strftime("%Y%m%d")
            category_code = self.CATEGORY_CODES.get(
                self.category,
                "GEN",
            )
            unique_part = uuid.uuid4().hex[:8].upper()

            self.ticket_number = (
                f"{category_code}-{date_part}-{unique_part}"
            )

        super().save(*args, **kwargs)

    def __str__(self):
        return self.ticket_number


class TicketMessage(models.Model):
    """A message exchanged between a ticket's customer and agent."""

    ticket = models.ForeignKey(
        Ticket,
        on_delete=models.CASCADE,
        related_name="messages",
    )

    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="ticket_messages",
    )

    message = models.TextField()

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"Message on {self.ticket.ticket_number}"

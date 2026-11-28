

# Create your models here.

from django.conf import settings
from django.db import models

from apps.tickets.models import Complaint


class ComplaintAIPrediction(models.Model):
    """Stores AI classification and priority recommendations for a complaint."""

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

    complaint = models.ForeignKey(
        Complaint,
        on_delete=models.CASCADE,
        related_name="ai_predictions",
    )

    predicted_category = models.CharField(
        max_length=30,
        choices=Category.choices,
    )

    predicted_priority = models.CharField(
        max_length=10,
        choices=Priority.choices,
    )

    confidence = models.DecimalField(
        max_digits=5,
        decimal_places=4,
        null=True,
        blank=True,
    )

    explanation = models.TextField(blank=True)

    provider = models.CharField(
        max_length=30,
        default="openai",
    )

    model_name = models.CharField(
        max_length=100,
        blank=True,
    )

    # Agent review information
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_ai_predictions",
    )

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    is_accepted = models.BooleanField(
        null=True,
        blank=True,
    )

    reviewed_category = models.CharField(
        max_length=30,
        choices=Category.choices,
        null=True,
        blank=True,
    )

    reviewed_priority = models.CharField(
        max_length=10,
        choices=Priority.choices,
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return (
            f"AI prediction for Complaint #{self.complaint_id} "
            f"- {self.predicted_category}"
        )



    def validate(self, attrs):
        prediction = self.instance

        if attrs["is_accepted"]:
            # Accepting means keeping the AI's original suggestions.
            if "reviewed_category" in attrs or "reviewed_priority" in attrs:
                raise serializers.ValidationError(
                    "When accepting a prediction, do not submit corrected values."
                )
        else:
            # Rejecting requires the agent to provide corrected values.
            if not attrs.get("reviewed_category"):
                raise serializers.ValidationError(
                    {"reviewed_category": "Required when rejecting an AI prediction."}
                )

            if not attrs.get("reviewed_priority"):
                raise serializers.ValidationError(
                    {"reviewed_priority": "Required when rejecting an AI prediction."}
                )

        return attrs

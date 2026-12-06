
from rest_framework import serializers

from .models import Complaint, Ticket, TicketMessage

from apps.ai_classifier.models import ComplaintAIPrediction


class ComplaintSerializer(serializers.ModelSerializer):
    customer_username = serializers.CharField(
        source="customer.username",
        read_only=True,
    )

    class Meta:
        model = Complaint
        fields = [
            "id",
            "customer_username",
            "subject",
            "description",
            "created_at",
        ]
        read_only_fields = ["id", "customer_username", "created_at"]


class TicketSerializer(serializers.ModelSerializer):
    complaint_id = serializers.IntegerField(
        source="complaint.id",
        read_only=True,
    )
    complaint_subject = serializers.CharField(
        source="complaint.subject",
        read_only=True,
    )
    complaint_description = serializers.CharField(
        source="complaint.description",
        read_only=True,
    )
    customer_username = serializers.CharField(
        source="complaint.customer.username",
        read_only=True,
    )
    agent_username = serializers.CharField(
        source="created_by_agent.username",
        read_only=True,
    )

    class Meta:
        model = Ticket
        fields = [
            "id",
            "ticket_number",
            "category",
            "complaint_id",
            "complaint_subject",
            "complaint_description",
            "customer_username",
            "agent_username",
            "priority",
            "status",
            "resolution_notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields


class AgentTicketCreateSerializer(serializers.ModelSerializer):

    complaint = serializers.PrimaryKeyRelatedField(
        queryset=Complaint.objects.all()
    )

    class Meta:
        model = Ticket
        fields = ["complaint", "category", "priority"]
        read_only_fields = ["category", "priority"]

    def validate(self, attrs):
        complaint = attrs["complaint"]

        if Ticket.objects.filter(complaint=complaint).exists():
            raise serializers.ValidationError({
                "complaint": (
                    "A ticket has already been created for this complaint."
                )
            })

        prediction = (
            ComplaintAIPrediction.objects
            .filter(
                complaint=complaint,
                is_accepted__isnull=False,
            )
            .order_by("-created_at")
            .first()
        )

        if prediction is None:
            raise serializers.ValidationError({
                "complaint": (
                    "The AI prediction must be reviewed before creating a ticket."
                )
            })

        if not prediction.reviewed_category or not prediction.reviewed_priority:
            raise serializers.ValidationError({
                "complaint": (
                    "The reviewed category and priority are missing."
                )
            })

        attrs["category"] = prediction.reviewed_category
        attrs["priority"] = prediction.reviewed_priority

        return attrs


class TicketStatusUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ticket
        fields = ["status", "resolution_notes"]

    def validate(self, attrs):
        status_value = attrs.get("status", self.instance.status)
        notes = attrs.get(
            "resolution_notes",
            self.instance.resolution_notes,
        )

        if status_value == Ticket.Status.RESOLVED and not notes.strip():
            raise serializers.ValidationError({
                "resolution_notes": (
                    "Please provide resolution notes before resolving."
                )
            })

        return attrs


class TicketMessageSerializer(serializers.ModelSerializer):
    sender_username = serializers.CharField(
        source="sender.username",
        read_only=True,
    )

    class Meta:
        model = TicketMessage
        fields = [
            "id",
            "ticket",
            "sender",
            "sender_username",
            "message",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "ticket",
            "sender",
            "sender_username",
            "created_at",
        ]

    def validate_message(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                "Message cannot be empty."
            )

        return value

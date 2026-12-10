
from rest_framework import serializers

from apps.tickets.models import Ticket
from .models import TicketFeedback


class TicketFeedbackSerializer(serializers.ModelSerializer):
    ticket = serializers.PrimaryKeyRelatedField(
        queryset=Ticket.objects.all()
    )

    class Meta:
        model = TicketFeedback
        fields = [
            "id",
            "ticket",
            "customer",
            "rating",
            "comment",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "customer",
            "created_at",
        ]

    def validate_ticket(self, value):
        if TicketFeedback.objects.filter(ticket=value).exists():
            raise serializers.ValidationError(
                "Feedback has already been submitted for this ticket."
            )
        return value

    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError(
                "Rating must be between 1 and 5."
            )
        return value

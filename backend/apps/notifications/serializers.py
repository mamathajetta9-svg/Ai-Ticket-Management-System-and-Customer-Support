
from rest_framework import serializers

from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    ticket_number = serializers.CharField(
        source="ticket.ticket_number",
        read_only=True,
    )

    class Meta:
        model = Notification
        fields = [
            "id",
            "ticket",
            "ticket_number",
            "notification_type",
            "message",
            "is_read",
            "created_at",
        ]
        read_only_fields = fields

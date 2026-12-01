import os

from rest_framework import serializers

from .models import TicketAttachment


class TicketAttachmentSerializer(serializers.ModelSerializer):
    file = serializers.FileField()

    class Meta:
        model = TicketAttachment
        fields = [
            "id",
            "ticket",
            "uploaded_by",
            "file",
            "original_filename",
            "uploaded_at",
        ]
        read_only_fields = [
            "id",
            "ticket",
            "uploaded_by",
            "original_filename",
            "uploaded_at",
        ]

    def validate_file(self, value):
        max_size = 5 * 1024 * 1024  # 5 MB
        allowed_extensions = {".jpg", ".jpeg", ".png", ".pdf"}

        if value.size > max_size:
            raise serializers.ValidationError(
                "File size cannot exceed 5 MB."
            )

        extension = os.path.splitext(value.name)[1].lower()

        if extension not in allowed_extensions:
            raise serializers.ValidationError(
                "Only JPG, JPEG, PNG, and PDF files are allowed."
            )

        return value

    def create(self, validated_data):
        uploaded_file = validated_data["file"]
        validated_data["original_filename"] = uploaded_file.name
        return super().create(validated_data)

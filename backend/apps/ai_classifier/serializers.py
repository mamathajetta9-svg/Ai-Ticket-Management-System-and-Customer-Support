
from rest_framework import serializers

from .models import ComplaintAIPrediction


class ComplaintAIPredictionSerializer(serializers.ModelSerializer):
    """Returns AI classification and review information."""

    class Meta:
        model = ComplaintAIPrediction
        fields = [
            "id",
            "complaint",
            "predicted_category",
            "predicted_priority",
            "confidence",
            "explanation",
            "provider",
            "model_name",
            "reviewed_by",
            "reviewed_at",
            "is_accepted",
            "reviewed_category",
            "reviewed_priority",
            "created_at",
        ]
        read_only_fields = fields


class ComplaintAIReviewSerializer(serializers.Serializer):
    """Validates an agent's review of an AI prediction."""

    is_accepted = serializers.BooleanField()

    reviewed_category = serializers.ChoiceField(
        choices=ComplaintAIPrediction.Category.choices,
        required=False,
    )

    reviewed_priority = serializers.ChoiceField(
        choices=ComplaintAIPrediction.Priority.choices,
        required=False,
    )

    def validate(self, attrs):
        if attrs["is_accepted"]:
            if "reviewed_category" in attrs or "reviewed_priority" in attrs:
                raise serializers.ValidationError(
                    "When accepting, do not submit corrected values."
                )
        else:
            if not attrs.get("reviewed_category"):
                raise serializers.ValidationError(
                    {"reviewed_category": "Required when rejecting."}
                )

            if not attrs.get("reviewed_priority"):
                raise serializers.ValidationError(
                    {"reviewed_priority": "Required when rejecting."}
                )

        return attrs

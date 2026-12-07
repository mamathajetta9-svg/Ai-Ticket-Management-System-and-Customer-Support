from django.shortcuts import render

# Create your views here.

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied

from apps.tickets.models import Complaint
from .services import classify_complaint, AIClassificationError
from .serializers import (
    ComplaintAIPredictionSerializer,
    ComplaintAIReviewSerializer,
)
from django.shortcuts import get_object_or_404
from django.utils import timezone

from .models import ComplaintAIPrediction
from apps.tickets.models import Ticket
from .suggested_reply_service import (
    generate_suggested_reply,
    SuggestedReplyError,
)


class ComplaintClassificationView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, complaint_id):
        # Only agents and administrators can request AI classification.
        if request.user.role not in ["AGENT", "ADMIN"]:
            raise PermissionDenied(
                "Only agents and administrators can classify complaints."
            )

        try:
            complaint = Complaint.objects.get(id=complaint_id)
        except Complaint.DoesNotExist:
            return Response(
                {"error": "Complaint not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        try:
            prediction = classify_complaint(complaint)
        except AIClassificationError as exc:
            return Response(
                {"error": str(exc)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        serializer = ComplaintAIPredictionSerializer(prediction)

        return Response(
            {
                "message": "Complaint classified successfully.",
                "prediction": serializer.data,
            },
            status=status.HTTP_201_CREATED,
        )



class ComplaintAIReviewView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, prediction_id):
        # Only agents and administrators can review AI predictions.
        if request.user.role not in ["AGENT", "ADMIN"]:
            raise PermissionDenied(
                "Only agents and administrators can review AI predictions."
            )

        prediction = get_object_or_404(
            ComplaintAIPrediction,
            id=prediction_id,
        )

        # Prevent reviewing the same prediction more than once.
        if prediction.is_accepted is not None:
            return Response(
                {"error": "This AI prediction has already been reviewed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = ComplaintAIReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        review_data = serializer.validated_data

        prediction.is_accepted = review_data["is_accepted"]

        if prediction.is_accepted:
            # Agent accepts the AI's original suggestions.
            prediction.reviewed_category = prediction.predicted_category
            prediction.reviewed_priority = prediction.predicted_priority
        else:
            # Agent rejects and corrects the AI's suggestions.
            prediction.reviewed_category = review_data["reviewed_category"]
            prediction.reviewed_priority = review_data["reviewed_priority"]

        prediction.reviewed_by = request.user
        prediction.reviewed_at = timezone.now()

        prediction.save(
            update_fields=[
                "is_accepted",
                "reviewed_category",
                "reviewed_priority",
                "reviewed_by",
                "reviewed_at",
            ]
        )

        result_serializer = ComplaintAIPredictionSerializer(prediction)

        return Response(
            {
                "message": "AI prediction reviewed successfully.",
                "prediction": result_serializer.data,
            },
            status=status.HTTP_200_OK,
        )

class SuggestedReplyView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, ticket_number):
        # Only agents can generate suggested replies.
        if request.user.role != "AGENT":
            raise PermissionDenied(
                "Only agents can generate suggested replies."
            )

        ticket = get_object_or_404(
            Ticket.objects.select_related(
                "complaint",
                "created_by_agent",
            ),
            ticket_number=ticket_number,
        )

        # Agents can access only tickets they created.
        if ticket.created_by_agent_id != request.user.id:
            raise PermissionDenied(
                "You can only generate replies for tickets you created."
            )

        try:
            suggested_reply = generate_suggested_reply(ticket)

        except SuggestedReplyError as exc:
            return Response(
                {"error": str(exc)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        return Response(
            {
                "message": "Suggested reply generated successfully.",
                "ticket_number": ticket.ticket_number,
                "suggested_reply": suggested_reply,
            },
            status=status.HTTP_200_OK,
        )

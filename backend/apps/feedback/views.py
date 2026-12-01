
# Create your views here.
from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied

from .models import TicketFeedback
from .serializers import TicketFeedbackSerializer


class TicketFeedbackListCreateView(generics.ListCreateAPIView):
    serializer_class = TicketFeedbackSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.role == "ADMIN":
            return TicketFeedback.objects.all()

        return TicketFeedback.objects.filter(customer=user)

    def perform_create(self, serializer):
        ticket = serializer.validated_data.get("ticket")

        if ticket.complaint.customer_id != self.request.user.id:
            raise PermissionDenied(
                "You can only submit feedback for your own ticket."
            )

        if ticket.status != "RESOLVED":
            raise PermissionDenied(
                "Feedback can only be submitted for resolved tickets."
            )

        serializer.save(
            customer=self.request.user,
        )
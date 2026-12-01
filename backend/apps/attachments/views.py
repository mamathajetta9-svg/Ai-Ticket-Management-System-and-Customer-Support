
# Create your views here.

from django.shortcuts import get_object_or_404
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from apps.tickets.models import Ticket

from .models import TicketAttachment
from .serializers import TicketAttachmentSerializer


class TicketAttachmentListCreateView(generics.ListCreateAPIView):
    serializer_class = TicketAttachmentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        ticket = get_object_or_404(
            Ticket,
            ticket_number=self.kwargs["ticket_number"],
        )

        user = self.request.user

        if user.role == "ADMIN":
            return TicketAttachment.objects.filter(ticket=ticket)

        if user.role == "CUSTOMER":
            if ticket.complaint.customer_id != user.id:
                return TicketAttachment.objects.none()

        elif user.role == "AGENT":
            if ticket.created_by_agent_id != user.id:
                return TicketAttachment.objects.none()

        else:
            return TicketAttachment.objects.none()

        return TicketAttachment.objects.filter(ticket=ticket)

    def perform_create(self, serializer):
        ticket = get_object_or_404(
            Ticket,
            ticket_number=self.kwargs["ticket_number"],
        )

        user = self.request.user

        if user.role == "CUSTOMER":
            if ticket.complaint.customer_id != user.id:
                from rest_framework.exceptions import PermissionDenied
                raise PermissionDenied(
                    "You can only upload attachments to your own tickets."
                )

        elif user.role == "AGENT":
            if ticket.created_by_agent_id != user.id:
                from rest_framework.exceptions import PermissionDenied
                raise PermissionDenied(
                    "You can only upload attachments to tickets you created."
                )

        elif user.role != "ADMIN":
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("You are not allowed to upload attachments.")

        uploaded_file = self.request.FILES.get("file")

        serializer.save(
            ticket=ticket,
            uploaded_by=user,
            original_filename=uploaded_file.name if uploaded_file else "",
        )


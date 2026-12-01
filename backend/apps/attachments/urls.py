from django.urls import path

from .views import TicketAttachmentListCreateView

urlpatterns = [
    path(
        "tickets/<str:ticket_number>/attachments/",
        TicketAttachmentListCreateView.as_view(),
        name="ticket-attachments",
    ),
]

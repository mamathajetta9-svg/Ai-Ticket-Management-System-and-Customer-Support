from django.urls import path

from .views import TicketFeedbackListCreateView


urlpatterns = [
    path(
        "",
        TicketFeedbackListCreateView.as_view(),
        name="ticket-feedback-list-create",
    ),
]
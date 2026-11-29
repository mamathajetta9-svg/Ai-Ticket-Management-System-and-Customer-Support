
from django.urls import path

from .views import (
    FAQListView,
    FAQAdminListCreateView,
    FAQAdminDetailView,
    FAQAskView,
)


urlpatterns = [
    # Authenticated users can view active FAQs
    path("", FAQListView.as_view(), name="faq-list"),

    path(
    "ask/",
    FAQAskView.as_view(),
    name="faq-ask",
),

    # Admin can create and list FAQs
    path(
        "admin/",
        FAQAdminListCreateView.as_view(),
        name="faq-admin-list-create",
    ),

    # Admin can retrieve, update, or delete an FAQ
    path(
        "admin/<int:pk>/",
        FAQAdminDetailView.as_view(),
        name="faq-admin-detail",
    ),
]

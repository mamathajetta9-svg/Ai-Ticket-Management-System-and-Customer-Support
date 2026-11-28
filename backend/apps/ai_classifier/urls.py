
from django.urls import path

from .views import (
    ComplaintClassificationView,
    ComplaintAIReviewView,
)

urlpatterns = [
    path(
        "classify/<int:complaint_id>/",
        ComplaintClassificationView.as_view(),
        name="classify-complaint",
    ),
    path(
        "predictions/<int:prediction_id>/review/",
        ComplaintAIReviewView.as_view(),
        name="review-ai-prediction",
    ),
]

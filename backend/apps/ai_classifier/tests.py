
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.utils import timezone

from rest_framework import status
from rest_framework.test import APITestCase

from apps.tickets.models import Complaint

from .models import ComplaintAIPrediction
from .services import AIClassificationError


User = get_user_model()


class ComplaintAIReviewTests(APITestCase):

    def setUp(self):
        # Create a customer
        self.customer = User.objects.create_user(
            username="ai_test_customer",
            email="ai_customer@example.com",
            password="TestPassword123!",
            role="CUSTOMER",
        )

        # Create an agent
        self.agent = User.objects.create_user(
            username="ai_test_agent",
            email="ai_agent@example.com",
            password="TestPassword123!",
            role="AGENT",
        )

        # Create a complaint
        self.complaint = Complaint.objects.create(
            customer=self.customer,
            subject="Cannot access account",
            description="I cannot log in to my account.",
        )

        # Create an AI prediction for the complaint
        self.prediction = ComplaintAIPrediction.objects.create(
            complaint=self.complaint,
            predicted_category="ACCOUNT_ACCESS",
            predicted_priority="HIGH",
            confidence=0.9500,
            explanation="The complaint describes a login problem.",
            provider="gemini",
            model_name="test-model",
        )

    def test_customer_cannot_classify_complaint(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            f"/api/ai/classify/{self.complaint.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_customer_cannot_review_prediction(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            f"/api/ai/predictions/{self.prediction.id}/review/",
            {"is_accepted": True},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_agent_can_accept_prediction(self):
        self.client.force_authenticate(user=self.agent)

        response = self.client.post(
            f"/api/ai/predictions/{self.prediction.id}/review/",
            {"is_accepted": True},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.prediction.refresh_from_db()

        self.assertTrue(self.prediction.is_accepted)
        self.assertEqual(
            self.prediction.reviewed_category,
            "ACCOUNT_ACCESS",
        )
        self.assertEqual(
            self.prediction.reviewed_priority,
            "HIGH",
        )
        self.assertEqual(
            self.prediction.reviewed_by,
            self.agent,
        )
        self.assertIsNotNone(self.prediction.reviewed_at)

    def test_agent_can_reject_and_correct_prediction(self):
        self.client.force_authenticate(user=self.agent)

        response = self.client.post(
            f"/api/ai/predictions/{self.prediction.id}/review/",
            {
                "is_accepted": False,
                "reviewed_category": "TECHNICAL_ISSUE",
                "reviewed_priority": "URGENT",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.prediction.refresh_from_db()

        self.assertFalse(self.prediction.is_accepted)
        self.assertEqual(
            self.prediction.reviewed_category,
            "TECHNICAL_ISSUE",
        )
        self.assertEqual(
            self.prediction.reviewed_priority,
            "URGENT",
        )
        self.assertEqual(
            self.prediction.reviewed_by,
            self.agent,
        )
        self.assertIsNotNone(self.prediction.reviewed_at)

    def test_rejection_requires_corrected_category_and_priority(self):
        self.client.force_authenticate(user=self.agent)

        response = self.client.post(
            f"/api/ai/predictions/{self.prediction.id}/review/",
            {"is_accepted": False},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_acceptance_cannot_include_corrections(self):
        self.client.force_authenticate(user=self.agent)

        response = self.client.post(
            f"/api/ai/predictions/{self.prediction.id}/review/",
            {
                "is_accepted": True,
                "reviewed_category": "TECHNICAL_ISSUE",
                "reviewed_priority": "URGENT",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_prediction_cannot_be_reviewed_twice(self):
        self.client.force_authenticate(user=self.agent)

        first_response = self.client.post(
            f"/api/ai/predictions/{self.prediction.id}/review/",
            {"is_accepted": True},
            format="json",
        )

        self.assertEqual(
            first_response.status_code,
            status.HTTP_200_OK,
        )

        second_response = self.client.post(
            f"/api/ai/predictions/{self.prediction.id}/review/",
            {"is_accepted": True},
            format="json",
        )

        self.assertEqual(
            second_response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_review_missing_prediction_returns_404(self):
        self.client.force_authenticate(user=self.agent)

        response = self.client.post(
            "/api/ai/predictions/999999/review/",
            {"is_accepted": True},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

    @patch("apps.ai_classifier.views.classify_complaint")
    def test_agent_can_classify_complaint(self, mock_classify):
        mock_classify.return_value = self.prediction

        self.client.force_authenticate(user=self.agent)

        response = self.client.post(
            f"/api/ai/classify/{self.complaint.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        self.assertEqual(
            response.data["prediction"]["predicted_category"],
            "ACCOUNT_ACCESS",
        )

        self.assertEqual(
            response.data["prediction"]["predicted_priority"],
            "HIGH",
        )

        mock_classify.assert_called_once_with(self.complaint)

    @patch("apps.ai_classifier.views.classify_complaint")
    def test_classification_service_error_returns_503(self, mock_classify):
        mock_classify.side_effect = AIClassificationError(
            "Gemini classification failed."
        )

        self.client.force_authenticate(user=self.agent)

        response = self.client.post(
            f"/api/ai/classify/{self.complaint.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_503_SERVICE_UNAVAILABLE,
        )

        self.assertIn("error", response.data)

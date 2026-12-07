
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.utils import timezone

from rest_framework import status
from rest_framework.test import APITestCase

from apps.tickets.models import Complaint, Ticket, TicketMessage

from .models import ComplaintAIPrediction
from .services import AIClassificationError
from .suggested_reply_service import SuggestedReplyError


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


class SuggestedReplyTests(APITestCase):

    def setUp(self):
        self.customer = User.objects.create_user(
            username="reply_test_customer",
            email="reply_customer@example.com",
            password="TestPassword123!",
            role="CUSTOMER",
        )

        self.agent = User.objects.create_user(
            username="reply_test_agent",
            email="reply_agent@example.com",
            password="TestPassword123!",
            role="AGENT",
        )

        self.other_agent = User.objects.create_user(
            username="reply_other_agent",
            email="reply_other_agent@example.com",
            password="TestPassword123!",
            role="AGENT",
        )

        self.complaint = Complaint.objects.create(
            customer=self.customer,
            subject="Cannot access account",
            description="I cannot log in to my account.",
        )

        self.ticket = Ticket.objects.create(
            complaint=self.complaint,
            created_by_agent=self.agent,
            category=Ticket.Category.ACCOUNT_ACCESS,
            priority=Ticket.Priority.HIGH,
        )

        self.url = (
            f"/api/ai/suggested-reply/"
            f"{self.ticket.ticket_number}/"
        )

    @patch("apps.ai_classifier.views.generate_suggested_reply")
    def test_agent_can_generate_suggested_reply(
        self,
        mock_generate,
    ):
        mock_generate.return_value = (
            "We are sorry for the inconvenience. "
            "Please try resetting your password."
        )

        self.client.force_authenticate(user=self.agent)

        initial_message_count = TicketMessage.objects.count()

        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(
            response.data["suggested_reply"],
            mock_generate.return_value,
        )

        mock_generate.assert_called_once_with(self.ticket)

        # Generating a suggestion must not send or save a message.
        self.assertEqual(
            TicketMessage.objects.count(),
            initial_message_count,
        )

    def test_customer_cannot_generate_suggested_reply(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_other_agent_cannot_access_ticket(self):
        self.client.force_authenticate(user=self.other_agent)

        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_missing_ticket_returns_404(self):
        self.client.force_authenticate(user=self.agent)

        response = self.client.post(
            "/api/ai/suggested-reply/GEN-NOT-FOUND/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

    @patch("apps.ai_classifier.views.generate_suggested_reply")
    def test_suggested_reply_service_error_returns_503(
        self,
        mock_generate,
    ):
        mock_generate.side_effect = SuggestedReplyError(
            "Unable to generate a suggested reply right now."
        )

        self.client.force_authenticate(user=self.agent)

        response = self.client.post(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_503_SERVICE_UNAVAILABLE,
        )

        self.assertIn("error", response.data)

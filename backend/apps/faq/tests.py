
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from .models import FAQ

from unittest.mock import patch

from .services import FAQAIError


User = get_user_model()


class FAQAPITests(APITestCase):

    def setUp(self):
        self.admin = User.objects.create_user(
            username="faq_admin",
            email="faq_admin@example.com",
            password="TestPass123!",
            role="ADMIN",
        )

        self.customer = User.objects.create_user(
            username="faq_customer",
            email="faq_customer@example.com",
            password="TestPass123!",
            role="CUSTOMER",
        )

        self.faq = FAQ.objects.create(
            question="How can I reset my password?",
            answer="Click Forgot Password on the login page.",
            category="ACCOUNT_ACCESS",
            is_active=True,
        )

    def test_customer_can_view_active_faqs(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.get("/api/faq/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

    def test_customer_cannot_create_faq(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            "/api/faq/admin/",
            {
                "question": "Customer FAQ",
                "answer": "This should not be created.",
                "category": "GENERAL",
                "is_active": True,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_admin_can_create_faq(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            "/api/faq/admin/",
            {
                "question": "How do I contact support?",
                "answer": "Submit a support complaint.",
                "category": "GENERAL",
                "is_active": True,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

    def test_admin_can_retrieve_faq(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.get(
            f"/api/faq/admin/{self.faq.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

    def test_admin_can_update_faq(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.put(
            f"/api/faq/admin/{self.faq.id}/",
            {
                "question": "Updated password reset question",
                "answer": "Follow the password reset instructions.",
                "category": "ACCOUNT_ACCESS",
                "is_active": True,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

    def test_admin_can_delete_faq(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.delete(
            f"/api/faq/admin/{self.faq.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )

    def test_customer_cannot_retrieve_admin_faq_detail(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.get(
            f"/api/faq/admin/{self.faq.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_inactive_faq_is_not_visible_to_customer(self):
        FAQ.objects.create(
            question="Inactive FAQ",
            answer="This should not be visible.",
            category="GENERAL",
            is_active=False,
        )

        self.client.force_authenticate(user=self.customer)

        response = self.client.get("/api/faq/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)





class FAQAIAssistanceTests(APITestCase):

    def setUp(self):
        self.customer = User.objects.create_user(
            username="ai_faq_customer",
            email="ai_faq_customer@example.com",
            password="TestPass123!",
            role="CUSTOMER",
        )

        FAQ.objects.create(
            question="How can I reset my password?",
            answer="Click Forgot Password on the login page.",
            category="ACCOUNT_ACCESS",
            is_active=True,
        )

    @patch("apps.faq.views.answer_faq_question")
    def test_customer_can_ask_ai_faq_question(
        self,
        mock_answer,
    ):
        self.client.force_authenticate(
            user=self.customer
        )

        mock_answer.return_value = {
            "answer": "Click Forgot Password on the login page.",
            "answered": True,
        }

        response = self.client.post(
            "/api/faq/ask/",
            {
                "question": "How can I reset my password?",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertTrue(
            response.data["answered"]
        )

        mock_answer.assert_called_once_with(
            "How can I reset my password?"
        )

    def test_empty_question_returns_400(self):
        self.client.force_authenticate(
            user=self.customer
        )

        response = self.client.post(
            "/api/faq/ask/",
            {
                "question": "",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    @patch("apps.faq.views.answer_faq_question")
    def test_ai_service_failure_returns_503(
        self,
        mock_answer,
    ):
        self.client.force_authenticate(
            user=self.customer
        )

        mock_answer.side_effect = FAQAIError(
            "AI FAQ assistance failed."
        )

        response = self.client.post(
            "/api/faq/ask/",
            {
                "question": "How can I reset my password?",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    def test_unauthenticated_user_cannot_ask_ai_faq(self):
        response = self.client.post(
            "/api/faq/ask/",
            {
                "question": "How can I reset my password?",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

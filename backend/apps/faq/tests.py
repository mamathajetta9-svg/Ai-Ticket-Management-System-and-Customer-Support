
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from .models import FAQ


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

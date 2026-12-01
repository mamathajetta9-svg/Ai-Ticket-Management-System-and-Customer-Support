

# Create your tests here.

from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from apps.tickets.models import Complaint, Ticket


User = get_user_model()


class AdminAnalyticsTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        self.admin = User.objects.create_user(
            username="analytics_admin",
            email="analytics_admin@example.com",
            password="TestPassword123!",
            role="ADMIN",
        )

        self.customer = User.objects.create_user(
            username="analytics_customer",
            email="analytics_customer@example.com",
            password="TestPassword123!",
            role="CUSTOMER",
        )

        self.agent = User.objects.create_user(
            username="analytics_agent",
            email="analytics_agent@example.com",
            password="TestPassword123!",
            role="AGENT",
        )

        complaint = Complaint.objects.create(
            customer=self.customer,
            subject="Analytics test complaint",
            description="Complaint for analytics testing.",
        )

        Ticket.objects.create(
            complaint=complaint,
            created_by_agent=self.agent,
            category=Ticket.Category.GENERAL,
            priority=Ticket.Priority.HIGH,
            status=Ticket.Status.RESOLVED,
        )

    def test_admin_can_access_analytics(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.get("/api/admin/analytics/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_tickets"], 1)
        self.assertEqual(response.data["total_customers"], 1)
        self.assertEqual(response.data["total_agents"], 1)
        self.assertEqual(response.data["total_admins"], 1)
        self.assertEqual(response.data["resolved_tickets"], 1)
        self.assertEqual(response.data["resolution_rate"], 100.0)

    def test_customer_cannot_access_analytics(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.get("/api/admin/analytics/")

        self.assertEqual(response.status_code, 403)

    def test_agent_cannot_access_analytics(self):
        self.client.force_authenticate(user=self.agent)

        response = self.client.get("/api/admin/analytics/")

        self.assertEqual(response.status_code, 403)

    def test_unauthenticated_user_cannot_access_analytics(self):
        response = self.client.get("/api/admin/analytics/")

        self.assertEqual(response.status_code, 401)

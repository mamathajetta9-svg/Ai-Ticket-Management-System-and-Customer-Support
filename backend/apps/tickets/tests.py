from django.test import TestCase

# Create your tests here.

from django.contrib.auth import get_user_model
from django.utils import timezone

from rest_framework import status
from rest_framework.test import APITestCase

from apps.tickets.models import Complaint, Ticket
from apps.ai_classifier.models import ComplaintAIPrediction


User = get_user_model()


class TicketWorkflowTests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username="test_customer",
            email="customer_test@example.com",
            password="TestPassword123!",
            role="CUSTOMER",
        )

        self.other_customer = User.objects.create_user(
            username="other_customer",
            email="other_customer_test@example.com",
            password="TestPassword123!",
            role="CUSTOMER",
        )

        self.agent = User.objects.create_user(
            username="test_agent",
            email="agent_test@example.com",
            password="TestPassword123!",
            role="AGENT",
        )

        self.other_agent = User.objects.create_user(
            username="other_agent",
            email="other_agent_test@example.com",
            password="TestPassword123!",
            role="AGENT",
        )

        self.complaint = Complaint.objects.create(
            customer=self.customer,
            subject="Unable to access account",
            description="I cannot log in to my account.",
        )

    def create_reviewed_prediction(
        self,
        complaint,
        category="ACCOUNT_ACCESS",
        priority="HIGH",
    ):
        return ComplaintAIPrediction.objects.create(
            complaint=complaint,
            predicted_category="GENERAL",
            predicted_priority="MEDIUM",
            is_accepted=False,
            reviewed_category=category,
            reviewed_priority=priority,
            reviewed_by=self.agent,
            reviewed_at=timezone.now(),
        )

    def create_ticket_for_complaint(self, complaint):
        self.create_reviewed_prediction(complaint)

        self.client.force_authenticate(user=self.agent)

        return self.client.post(
            "/api/tickets/",
            {"complaint": complaint.id},
            format="json",
        )

    def test_customer_can_submit_complaint(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            "/api/tickets/complaints/",
            {
                "subject": "Payment problem",
                "description": "My payment was deducted twice.",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["subject"], "Payment problem")
        self.assertEqual(
            Complaint.objects.filter(customer=self.customer).count(),
            2,
        )

    def test_agent_cannot_submit_complaint(self):
        self.client.force_authenticate(user=self.agent)

        response = self.client.post(
            "/api/tickets/complaints/",
            {
                "subject": "Agent complaint",
                "description": "This should not be allowed.",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_customer_cannot_create_ticket(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            "/api/tickets/",
            {"complaint": self.complaint.id},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_agent_cannot_create_ticket_before_ai_review(self):
        self.client.force_authenticate(user=self.agent)

        response = self.client.post(
            "/api/tickets/",
            {"complaint": self.complaint.id},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_ticket_uses_reviewed_category_and_priority(self):
        self.create_reviewed_prediction(
            self.complaint,
            category="TECHNICAL_ISSUE",
            priority="URGENT",
        )

        self.client.force_authenticate(user=self.agent)

        response = self.client.post(
            "/api/tickets/",
            {"complaint": self.complaint.id},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["category"], "TECHNICAL_ISSUE")
        self.assertEqual(response.data["priority"], "URGENT")
        self.assertTrue(response.data["ticket_number"].startswith("TECH-"))

    def test_agent_cannot_create_duplicate_ticket(self):
        first_response = self.create_ticket_for_complaint(self.complaint)

        self.assertEqual(
            first_response.status_code,
            status.HTTP_201_CREATED,
        )

        second_response = self.client.post(
            "/api/tickets/",
            {"complaint": self.complaint.id},
            format="json",
        )

        self.assertEqual(
            second_response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_customer_can_track_own_ticket(self):
        ticket_response = self.create_ticket_for_complaint(self.complaint)

        self.assertEqual(
            ticket_response.status_code,
            status.HTTP_201_CREATED,
        )

        ticket_number = ticket_response.data["ticket_number"]

        self.client.force_authenticate(user=self.customer)

        response = self.client.get(
            f"/api/tickets/track/{ticket_number}/"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["ticket_number"], ticket_number)

    def test_customer_cannot_track_another_customer_ticket(self):
        ticket_response = self.create_ticket_for_complaint(self.complaint)
        ticket_number = ticket_response.data["ticket_number"]

        self.client.force_authenticate(user=self.other_customer)

        response = self.client.get(
            f"/api/tickets/track/{ticket_number}/"
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_agent_cannot_use_customer_tracking_endpoint(self):
        ticket_response = self.create_ticket_for_complaint(self.complaint)
        ticket_number = ticket_response.data["ticket_number"]

        self.client.force_authenticate(user=self.agent)

        response = self.client.get(
            f"/api/tickets/track/{ticket_number}/"
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

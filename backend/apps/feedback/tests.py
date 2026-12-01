

# Create your tests here.


from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from rest_framework import status

from apps.tickets.models import Complaint, Ticket
from apps.feedback.models import TicketFeedback


User = get_user_model()


class TicketFeedbackTests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username="feedback_customer",
            email="feedback_customer@example.com",
            password="TestPass123!",
            role="CUSTOMER",
        )

        self.other_customer = User.objects.create_user(
            username="other_feedback_customer",
            email="other_feedback_customer@example.com",
            password="TestPass123!",
            role="CUSTOMER",
        )

        self.agent = User.objects.create_user(
            username="feedback_agent",
            email="feedback_agent@example.com",
            password="TestPass123!",
            role="AGENT",
        )

        self.complaint = Complaint.objects.create(
            customer=self.customer,
            subject="Feedback test complaint",
            description="Testing feedback submission.",
        )

        self.ticket = Ticket.objects.create(
            complaint=self.complaint,
            created_by_agent=self.agent,
            priority="MEDIUM",
            status="RESOLVED",
        )

        self.url = "/api/feedback/"

    def test_customer_can_submit_feedback_for_own_resolved_ticket(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            self.url,
            {
                "ticket": self.ticket.id,
                "rating": 5,
                "comment": "Good support.",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(TicketFeedback.objects.count(), 1)

    def test_customer_cannot_submit_feedback_for_other_customer_ticket(self):
        self.client.force_authenticate(user=self.other_customer)

        response = self.client.post(
            self.url,
            {
                "ticket": self.ticket.id,
                "rating": 4,
                "comment": "Not my ticket.",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_feedback_requires_resolved_ticket(self):
        self.ticket.status = "OPEN"
        self.ticket.save()

        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            self.url,
            {
                "ticket": self.ticket.id,
                "rating": 5,
                "comment": "Still open.",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_rating_must_be_between_one_and_five(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            self.url,
            {
                "ticket": self.ticket.id,
                "rating": 6,
                "comment": "Invalid rating.",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_customer_can_list_own_feedback(self):
        TicketFeedback.objects.create(
            ticket=self.ticket,
            customer=self.customer,
            rating=5,
            comment="Excellent.",
        )

        self.client.force_authenticate(user=self.customer)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

    def test_unauthenticated_user_cannot_access_feedback(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


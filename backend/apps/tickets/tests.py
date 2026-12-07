
from django.contrib.auth import get_user_model
from django.utils import timezone

from rest_framework import status
from rest_framework.test import APITestCase

from apps.tickets.models import Complaint, Ticket, TicketMessage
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

    def test_customer_can_only_list_own_complaints(self):
        Complaint.objects.create(
            customer=self.other_customer,
            subject="Other complaint",
            description="Another customer's complaint.",
        )

        self.client.force_authenticate(user=self.customer)
        response = self.client.get("/api/tickets/complaints/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(
            response.data[0]["subject"],
            self.complaint.subject,
        )

    def test_agent_can_list_all_complaints(self):
        Complaint.objects.create(
            customer=self.other_customer,
            subject="Other complaint",
            description="Another complaint.",
        )

        self.client.force_authenticate(user=self.agent)
        response = self.client.get("/api/tickets/complaints/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_customer_can_only_list_own_tickets(self):
        self.create_ticket_for_complaint(self.complaint)

        other_complaint = Complaint.objects.create(
            customer=self.other_customer,
            subject="Other ticket complaint",
            description="Another customer's issue.",
        )

        Ticket.objects.create(
            complaint=other_complaint,
            created_by_agent=self.agent,
            category="GENERAL",
            priority="LOW",
        )

        self.client.force_authenticate(user=self.customer)
        response = self.client.get("/api/tickets/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(
            response.data[0]["customer_username"],
            self.customer.username,
        )

    def test_agent_can_only_list_tickets_they_created(self):
        self.create_ticket_for_complaint(self.complaint)

        other_complaint = Complaint.objects.create(
            customer=self.other_customer,
            subject="Other agent ticket",
            description="Created by another agent.",
        )

        Ticket.objects.create(
            complaint=other_complaint,
            created_by_agent=self.other_agent,
            category="GENERAL",
            priority="LOW",
        )

        self.client.force_authenticate(user=self.agent)
        response = self.client.get("/api/tickets/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(
            response.data[0]["agent_username"],
            self.agent.username,
        )

    def test_admin_can_list_all_tickets(self):
        self.create_ticket_for_complaint(self.complaint)

        other_complaint = Complaint.objects.create(
            customer=self.other_customer,
            subject="Another ticket",
            description="Another customer's issue.",
        )

        Ticket.objects.create(
            complaint=other_complaint,
            created_by_agent=self.other_agent,
            category="GENERAL",
            priority="LOW",
        )

        admin = User.objects.create_user(
            username="ticket_admin",
            email="ticket_admin@example.com",
            password="TestPassword123!",
            role="ADMIN",
        )

        self.client.force_authenticate(user=admin)
        response = self.client.get("/api/tickets/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_creating_agent_can_update_ticket_status(self):
        self.create_ticket_for_complaint(self.complaint)
        ticket = Ticket.objects.get(complaint=self.complaint)

        self.client.force_authenticate(user=self.agent)
        response = self.client.patch(
            f"/api/tickets/{ticket.ticket_number}/status/",
            {"status": "IN_PROGRESS"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        ticket.refresh_from_db()
        self.assertEqual(ticket.status, "IN_PROGRESS")

    def test_another_agent_cannot_update_ticket_status(self):
        self.create_ticket_for_complaint(self.complaint)
        ticket = Ticket.objects.get(complaint=self.complaint)

        self.client.force_authenticate(user=self.other_agent)
        response = self.client.patch(
            f"/api/tickets/{ticket.ticket_number}/status/",
            {"status": "IN_PROGRESS"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_customer_cannot_update_ticket_status(self):
        self.create_ticket_for_complaint(self.complaint)
        ticket = Ticket.objects.get(complaint=self.complaint)

        self.client.force_authenticate(user=self.customer)
        response = self.client.patch(
            f"/api/tickets/{ticket.ticket_number}/status/",
            {"status": "CLOSED"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_resolving_ticket_requires_resolution_notes(self):
        self.create_ticket_for_complaint(self.complaint)
        ticket = Ticket.objects.get(complaint=self.complaint)

        self.client.force_authenticate(user=self.agent)
        response = self.client.patch(
            f"/api/tickets/{ticket.ticket_number}/status/",
            {"status": "RESOLVED"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_ticket_can_be_resolved_with_resolution_notes(self):
        self.create_ticket_for_complaint(self.complaint)
        ticket = Ticket.objects.get(complaint=self.complaint)

        self.client.force_authenticate(user=self.agent)
        response = self.client.patch(
            f"/api/tickets/{ticket.ticket_number}/status/",
            {
                "status": "RESOLVED",
                "resolution_notes": "The account access issue was fixed.",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        ticket.refresh_from_db()
        self.assertEqual(ticket.status, "RESOLVED")
        self.assertEqual(
            ticket.resolution_notes,
            "The account access issue was fixed.",
        )


class TicketMessagingTests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username="message_customer",
            email="message_customer@example.com",
            password="TestPassword123!",
            role="CUSTOMER",
        )

        self.other_customer = User.objects.create_user(
            username="other_message_customer",
            email="other_message_customer@example.com",
            password="TestPassword123!",
            role="CUSTOMER",
        )

        self.agent = User.objects.create_user(
            username="message_agent",
            email="message_agent@example.com",
            password="TestPassword123!",
            role="AGENT",
        )

        self.other_agent = User.objects.create_user(
            username="other_message_agent",
            email="other_message_agent@example.com",
            password="TestPassword123!",
            role="AGENT",
        )

        complaint = Complaint.objects.create(
            customer=self.customer,
            subject="Login issue",
            description="I cannot access my account.",
        )

        self.ticket = Ticket.objects.create(
            complaint=complaint,
            created_by_agent=self.agent,
            category="ACCOUNT_ACCESS",
            priority="HIGH",
        )

        self.message_url = (
            f"/api/tickets/{self.ticket.ticket_number}/messages/"
        )

    def test_customer_can_send_ticket_message(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            self.message_url,
            {"message": "I still cannot access my account."},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(
            response.data["message"],
            "I still cannot access my account.",
        )
        self.assertEqual(
            response.data["sender_username"],
            self.customer.username,
        )
        self.assertEqual(TicketMessage.objects.count(), 1)

    def test_agent_can_reply_to_ticket_message(self):
        self.client.force_authenticate(user=self.agent)

        response = self.client.post(
            self.message_url,
            {"message": "We are investigating your issue."},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(
            response.data["sender_username"],
            self.agent.username,
        )

    def test_customer_can_view_conversation_history(self):
        TicketMessage.objects.create(
            ticket=self.ticket,
            sender=self.customer,
            message="Please help me.",
        )

        TicketMessage.objects.create(
            ticket=self.ticket,
            sender=self.agent,
            message="We will help you.",
        )

        self.client.force_authenticate(user=self.customer)
        response = self.client.get(self.message_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)
        self.assertEqual(
            response.data[0]["message"],
            "Please help me.",
        )
        self.assertEqual(
            response.data[1]["message"],
            "We will help you.",
        )

    def test_other_customer_cannot_access_conversation(self):
        self.client.force_authenticate(user=self.other_customer)

        response = self.client.get(self.message_url)

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_other_agent_cannot_send_message(self):
        self.client.force_authenticate(user=self.other_agent)

        response = self.client.post(
            self.message_url,
            {"message": "Unauthorized message."},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_empty_message_is_rejected(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.post(
            self.message_url,
            {"message": "   "},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(TicketMessage.objects.count(), 0)

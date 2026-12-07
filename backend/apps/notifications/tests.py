

# Create your tests here.


from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from apps.tickets.models import Complaint, Ticket
from apps.notifications.models import Notification
from apps.notifications.models import Notification
from apps.notifications.services import (
    notify_ticket_created,
    notify_ticket_status_updated,
)

User = get_user_model()


class NotificationAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()

        self.customer = User.objects.create_user(
    username="notification_customer",
    email="notification_customer@example.com",
    password="TestPassword123!",
    role="CUSTOMER",
    )

        self.other_customer = User.objects.create_user(
    username="other_notification_customer",
    email="other_notification_customer@example.com",
    password="TestPassword123!",
    role="CUSTOMER",
    )

        self.agent = User.objects.create_user(
    username="notification_agent",
    email="notification_agent@example.com",
    password="TestPassword123!",
    role="AGENT",
    )

        complaint = Complaint.objects.create(
            customer=self.customer,
            subject="Notification test complaint",
            description="Testing notifications.",
    )

        self.ticket = Ticket.objects.create(
            complaint=complaint,
            created_by_agent=self.agent,
            category="GENERAL",
            priority="LOW",
    )

        self.notification = Notification.objects.create(
            recipient=self.customer,
            ticket=self.ticket,
            notification_type=Notification.NotificationType.TICKET_CREATED,
            message=f"Your ticket {self.ticket.ticket_number} has been created.",
    )

    def test_customer_can_view_own_notifications(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.get("/api/notifications/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["id"], self.notification.id)

    def test_customer_can_mark_own_notification_as_read(self):
        self.client.force_authenticate(user=self.customer)

        response = self.client.patch(
            f"/api/notifications/{self.notification.id}/read/"
        )

        self.assertEqual(response.status_code, 200)

        self.notification.refresh_from_db()
        self.assertTrue(self.notification.is_read)

    def test_customer_cannot_mark_other_users_notification_as_read(self):
        self.client.force_authenticate(user=self.other_customer)

        response = self.client.patch(
            f"/api/notifications/{self.notification.id}/read/"
        )

        self.assertEqual(response.status_code, 404)

        self.notification.refresh_from_db()
        self.assertFalse(self.notification.is_read)

    def test_unauthenticated_user_cannot_view_notifications(self):
        response = self.client.get("/api/notifications/")

        self.assertEqual(response.status_code, 401)


class NotificationServiceTests(TestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username="service_customer",
            email="service_customer@example.com",
            password="TestPassword123!",
            role="CUSTOMER",
        )

        self.agent = User.objects.create_user(
            username="service_agent",
            email="service_agent@example.com",
            password="TestPassword123!",
            role="AGENT",
        )

        complaint = Complaint.objects.create(
            customer=self.customer,
            subject="Service test complaint",
            description="Testing notification services.",
        )

        self.ticket = Ticket.objects.create(
            complaint=complaint,
            created_by_agent=self.agent,
            category="GENERAL",
            priority="MEDIUM",
        )

    def test_ticket_creation_notifies_customer_and_agent(self):
        notify_ticket_created(self.ticket)

        notifications = Notification.objects.filter(
            ticket=self.ticket,
        )

        self.assertEqual(notifications.count(), 2)
        self.assertSetEqual(
            set(notifications.values_list("recipient_id", flat=True)),
            {self.customer.id, self.agent.id},
        )
        self.assertEqual(
            set(notifications.values_list("notification_type", flat=True)),
            {"TICKET_CREATED"},
        )

    def test_status_update_notifies_customer_and_agent(self):
        self.ticket.status = "IN_PROGRESS"

        notify_ticket_status_updated(self.ticket)

        notifications = Notification.objects.filter(
            ticket=self.ticket,
        )

        self.assertEqual(notifications.count(), 2)
        self.assertSetEqual(
            set(notifications.values_list("recipient_id", flat=True)),
            {self.customer.id, self.agent.id},
        )
        self.assertEqual(
            set(notifications.values_list("notification_type", flat=True)),
            {"STATUS_UPDATED"},
        )

    def test_resolved_status_sends_resolved_notifications(self):
        self.ticket.status = "RESOLVED"

        notify_ticket_status_updated(self.ticket)

        notifications = Notification.objects.filter(
            ticket=self.ticket,
        )

        self.assertEqual(notifications.count(), 2)
        self.assertEqual(
            set(notifications.values_list("notification_type", flat=True)),
            {"TICKET_RESOLVED"},
        )

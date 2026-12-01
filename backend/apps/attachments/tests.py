

# Create your tests here.

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from apps.tickets.models import Complaint, Ticket
from apps.attachments.models import TicketAttachment


User = get_user_model()


class TicketAttachmentTests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username="attachment_customer",
            email="attachment_customer@example.com",
            password="TestPassword123!",
            role="CUSTOMER",
        )

        self.agent = User.objects.create_user(
            username="attachment_agent",
            email="attachment_agent@example.com",
            password="TestPassword123!",
            role="AGENT",
        )

        self.other_customer = User.objects.create_user(
            username="other_attachment_customer",
            email="other_attachment_customer@example.com",
            password="TestPassword123!",
            role="CUSTOMER",
        )

        self.complaint = Complaint.objects.create(
            customer=self.customer,
            subject="Attachment test complaint",
            description="Testing ticket attachments",
        )

        self.ticket = Ticket.objects.create(
            complaint=self.complaint,
            created_by_agent=self.agent,
            priority="HIGH",
            status="OPEN",
        )

        self.url = reverse(
            "ticket-attachments",
            kwargs={"ticket_number": self.ticket.ticket_number},
        )

    def authenticate(self, user):
        token = RefreshToken.for_user(user).access_token
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {token}"
        )

    def test_customer_can_upload_attachment_to_own_ticket(self):
        self.authenticate(self.customer)

        uploaded_file = SimpleUploadedFile(
            "screenshot.png",
            b"fake png content",
            content_type="image/png",
        )

        response = self.client.post(
            self.url,
            {"file": uploaded_file},
            format="multipart",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(TicketAttachment.objects.count(), 1)

    def test_customer_cannot_upload_to_another_customers_ticket(self):
        self.authenticate(self.other_customer)

        uploaded_file = SimpleUploadedFile(
            "screenshot.png",
            b"fake png content",
            content_type="image/png",
        )

        response = self.client.post(
            self.url,
            {"file": uploaded_file},
            format="multipart",
        )

        self.assertEqual(response.status_code, 403)

    def test_rejects_unsupported_file_extension(self):
        self.authenticate(self.customer)

        uploaded_file = SimpleUploadedFile(
            "script.exe",
            b"test content",
            content_type="application/octet-stream",
        )

        response = self.client.post(
            self.url,
            {"file": uploaded_file},
            format="multipart",
        )

        self.assertEqual(response.status_code, 400)

    def test_rejects_file_larger_than_5mb(self):
        self.authenticate(self.customer)

        uploaded_file = SimpleUploadedFile(
            "large.pdf",
            b"x" * (5 * 1024 * 1024 + 1),
            content_type="application/pdf",
        )

        response = self.client.post(
            self.url,
            {"file": uploaded_file},
            format="multipart",
        )

        self.assertEqual(response.status_code, 400)

    def test_customer_can_list_own_ticket_attachments(self):
        self.authenticate(self.customer)

        TicketAttachment.objects.create(
            ticket=self.ticket,
            uploaded_by=self.customer,
            file=SimpleUploadedFile(
                "document.pdf",
                b"pdf content",
                content_type="application/pdf",
            ),
            original_filename="document.pdf",
        )

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

    def test_unauthenticated_user_cannot_upload(self):
        uploaded_file = SimpleUploadedFile(
            "screenshot.png",
            b"fake png content",
            content_type="image/png",
        )

        response = self.client.post(
            self.url,
            {"file": uploaded_file},
            format="multipart",
        )

        self.assertEqual(response.status_code, 401)


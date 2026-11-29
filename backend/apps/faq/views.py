

# Create your views here.

from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import FAQ
from .serializers import FAQSerializer

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from .services import answer_faq_question, FAQAIError


class FAQListView(generics.ListAPIView):
    """
    Allow authenticated users to view active FAQs.
    """

    serializer_class = FAQSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return FAQ.objects.filter(is_active=True)


class FAQAdminListCreateView(generics.ListCreateAPIView):
    """
    Allow administrators to list and create FAQs.
    """

    serializer_class = FAQSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if self.request.user.role == "ADMIN":
            return FAQ.objects.all()

        return FAQ.objects.none()

    def perform_create(self, serializer):
        if self.request.user.role != "ADMIN":
            from rest_framework.exceptions import PermissionDenied

            raise PermissionDenied(
                "Only administrators can create FAQs."
            )

        serializer.save()


class FAQAdminDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    Allow administrators to view, update, and delete FAQs.
    """

    queryset = FAQ.objects.all()
    serializer_class = FAQSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        if self.request.user.role != "ADMIN":
            from rest_framework.exceptions import PermissionDenied

            raise PermissionDenied(
                "Only administrators can manage FAQs."
            )

        return super().get_object()
class FAQAskView(APIView):
    """
    Allow authenticated users to ask questions
    using AI-powered FAQ assistance.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        question = request.data.get("question", "")

        if not isinstance(question, str) or not question.strip():
            return Response(
                {
                    "detail": "Please provide a question."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(question.strip()) > 1000:
            return Response(
                {
                    "detail": "Question must not exceed 1000 characters."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            result = answer_faq_question(
                question.strip()
            )

            return Response(
                result,
                status=status.HTTP_200_OK,
            )

        except FAQAIError as exc:
            return Response(
                {
                    "detail": str(exc)
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

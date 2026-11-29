

# Create your views here.

from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import FAQ
from .serializers import FAQSerializer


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

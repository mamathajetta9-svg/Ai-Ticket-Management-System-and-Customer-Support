
from django.contrib.auth import update_session_auth_hash
from django.db import IntegrityError, transaction
from django.utils.text import slugify

from rest_framework import generics, status
from rest_framework.exceptions import AuthenticationFailed, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.settings import api_settings
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
    OutstandingToken,
)
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .models import User
from .permissions import IsAdmin
from .serializers import (
    AgentCreateSerializer,
    CustomTokenObtainPairSerializer,
    GoogleLoginSerializer,
    PasswordChangeSerializer,
    ProfileSerializer,
    RegisterSerializer,
    SecureTokenRefreshSerializer,
)


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class CustomLoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class GoogleLoginView(APIView):
    permission_classes = [AllowAny]

    @transaction.atomic
    def post(self, request):
        serializer = GoogleLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        payload = serializer.context["google_payload"]
        email = payload["email"].strip().lower()
        google_id = payload["sub"]

        try:
            user = User.objects.select_for_update().filter(
                google_id=google_id
            ).first()

            if user is None:
                user = User.objects.select_for_update().filter(
                    email__iexact=email
                ).first()

            if user is not None:
                if user.google_id and user.google_id != google_id:
                    raise AuthenticationFailed(
                        "This email is already linked to another Google account."
                    )

                if (
                    not user.google_id
                    and (
                        user.role != User.Role.CUSTOMER
                        or user.is_staff
                        or user.is_superuser
                    )
                ):
                    raise AuthenticationFailed(
                        "Google sign-in cannot be linked automatically to a privileged "
                        "account. Ask an administrator to configure the account."
                    )

                if not user.is_active:
                    raise AuthenticationFailed("This account is inactive.")

                if not user.google_id:
                    user.google_id = google_id
                    user.save(update_fields=["google_id"])

            else:
                base = slugify(email.split("@", 1)[0])[:120] or "google_user"
                username = base
                suffix = 1

                while User.objects.filter(username=username).exists():
                    username = f"{base}_{suffix}"
                    suffix += 1

                user = User.objects.create_user(
                    username=username,
                    email=email,
                    password=None,
                    google_id=google_id,
                    role=User.Role.CUSTOMER,
                )

        except IntegrityError as exc:
            raise ValidationError(
                "This Google account could not be linked safely. Please retry sign-in."
            ) from exc

        refresh = RefreshToken.for_user(user)
        refresh["username"] = user.username
        refresh["email"] = user.email
        refresh["role"] = user.role

        return Response(
            {
                "refresh": str(refresh),
                "access": str(refresh.access_token),
                "user": {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                    "role": user.role,
                },
            },
            status=status.HTTP_200_OK,
        )


class CustomTokenRefreshView(TokenRefreshView):
    serializer_class = SecureTokenRefreshSerializer


class MyProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = ProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")

        if not refresh_token:
            raise ValidationError({
                "refresh": "This field is required."
            })

        try:
            refresh = RefreshToken(refresh_token)
        except (TokenError, TypeError):
            raise AuthenticationFailed("Invalid or expired refresh token.")

        token_user_id = refresh.payload.get(api_settings.USER_ID_CLAIM)

        if str(token_user_id) != str(request.user.pk):
            raise AuthenticationFailed(
                "Refresh token does not belong to this user."
            )

        refresh.blacklist()

        return Response(
            {
                "detail": "Logout successful. Refresh token has been revoked."
            },
            status=status.HTTP_205_RESET_CONTENT,
        )


class PasswordChangeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = PasswordChangeSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)

        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save(update_fields=["password"])
        update_session_auth_hash(request, request.user)

        for token in OutstandingToken.objects.filter(user=request.user):
            BlacklistedToken.objects.get_or_create(token=token)

        return Response(
            {"detail": "Password changed. Please log in again."},
            status=status.HTTP_200_OK,
        )


class AgentCreateView(generics.CreateAPIView):
    serializer_class = AgentCreateSerializer
    permission_classes = [IsAuthenticated, IsAdmin]


class AdminCustomerListView(generics.ListAPIView):
    serializer_class = ProfileSerializer
    permission_classes = [IsAuthenticated, IsAdmin]

    def get_queryset(self):
        return User.objects.filter(
            role=User.Role.CUSTOMER
        ).order_by("-date_joined")


class AdminAgentListView(generics.ListAPIView):
    serializer_class = ProfileSerializer
    permission_classes = [IsAuthenticated, IsAdmin]

    def get_queryset(self):
        return User.objects.filter(
            role=User.Role.AGENT
        ).order_by("-date_joined")


class AdminUserStatusUpdateView(APIView):
    permission_classes = [IsAuthenticated, IsAdmin]

    def patch(self, request, user_id):
        try:
            user = User.objects.get(
                pk=user_id,
                role__in=[User.Role.CUSTOMER, User.Role.AGENT],
            )
        except User.DoesNotExist:
            return Response(
                {"detail": "Customer or agent account not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if "is_active" not in request.data:
            raise ValidationError({
                "is_active": "This field is required."
            })

        value = request.data["is_active"]

        if not isinstance(value, bool):
            raise ValidationError({
                "is_active": "Provide true or false."
            })

        user.is_active = value
        user.save(update_fields=["is_active"])

        return Response(
            {
                "message": (
                    "Account activated successfully."
                    if value
                    else "Account deactivated successfully."
                ),
                "user": ProfileSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )

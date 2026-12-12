from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.db.models import Q
from rest_framework import serializers
from rest_framework.exceptions import APIException, AuthenticationFailed
from rest_framework_simplejwt.exceptions import InvalidToken
from rest_framework_simplejwt.serializers import (
    TokenObtainPairSerializer,
    TokenRefreshSerializer,
)
from rest_framework_simplejwt.settings import api_settings

from .models import User


def verify_google_id_token(token, client_id):
    """Verify a Google ID token's signature, issuer, expiry, and audience."""
    from google.auth.transport.requests import Request
    from google.oauth2 import id_token

    return id_token.verify_oauth2_token(token, Request(), audience=client_id)


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        required=True,
        validators=[validate_password],
        trim_whitespace=False,
    )

    class Meta:
        model = User
        fields = ["username", "email", "password"]

    def validate_email(self, value):
        return value.strip().lower()

    def create(self, validated_data):
        # Role and staff flags are intentionally not accepted from public input.
        return User.objects.create_user(**validated_data, role=User.Role.CUSTOMER)


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Accept username or email in the standard SimpleJWT username field."""

    def validate(self, attrs):
        login_value = (attrs.get(self.username_field) or "").strip()
        password = attrs.get("password")
        user = User.objects.filter(
            Q(username__iexact=login_value) | Q(email__iexact=login_value)
        ).first()

        authenticated_user = None
        if user is not None:
            authenticated_user = authenticate(
                request=self.context.get("request"),
                username=user.username,
                password=password,
            )

        if authenticated_user is None or not authenticated_user.is_active:
            raise AuthenticationFailed(
                "No active account found with the provided credentials."
            )

        refresh = self.get_token(authenticated_user)
        return {
            "refresh": str(refresh),
            "access": str(refresh.access_token),
        }

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["username"] = user.username
        token["email"] = user.email
        token["role"] = user.role
        return token


class SecureTokenRefreshSerializer(TokenRefreshSerializer):
    """Reject refresh tokens for disabled or deleted accounts."""

    def validate(self, attrs):
        refresh = self.token_class(attrs["refresh"])
        user_id = refresh.get(api_settings.USER_ID_CLAIM)
        if user_id is None:
            raise InvalidToken("Refresh token does not identify a user.")

        user = User.objects.filter(pk=user_id).only("is_active").first()
        if user is None or not user.is_active:
            raise InvalidToken("No active account is associated with this token.")

        return super().validate(attrs)



class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "email", "role", "is_active", "date_joined"]
        read_only_fields = ["id", "role", "is_active", "date_joined"]

    def validate_username(self, value):
        existing_users = User.objects.filter(username__iexact=value)

        if self.instance:
            existing_users = existing_users.exclude(pk=self.instance.pk)

        if existing_users.exists():
            raise serializers.ValidationError(
                "This username is already taken."
            )

        return value

    def validate_email(self, value):
        value = value.strip().lower()
        existing_users = User.objects.filter(email__iexact=value)

        if self.instance:
            existing_users = existing_users.exclude(pk=self.instance.pk)

        if existing_users.exists():
            raise serializers.ValidationError(
                "This email address is already registered."
            )

        return value



class AgentCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        validators=[validate_password],
        trim_whitespace=False,
    )

    class Meta:
        model = User
        fields = ["username", "email", "password"]

    def validate_email(self, value):
        return value.strip().lower()

    def create(self, validated_data):
        return User.objects.create_user(**validated_data, role=User.Role.AGENT)


class PasswordChangeSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True, trim_whitespace=False)
    new_password = serializers.CharField(
        write_only=True,
        validators=[validate_password],
        trim_whitespace=False,
    )

    def validate_old_password(self, value):
        user = self.context["request"].user
        if not user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect.")
        return value

    def validate_new_password(self, value):
        user = self.context["request"].user
        validate_password(value, user=user)
        if user.check_password(value):
            raise serializers.ValidationError(
                "New password must be different from the current password."
            )
        return value


class GoogleLoginSerializer(serializers.Serializer):
    id_token = serializers.CharField(write_only=True, trim_whitespace=True)

    def validate_id_token(self, value):
        if not settings.GOOGLE_CLIENT_ID:
            raise APIException(
                "Google sign-in is not configured. Set GOOGLE_CLIENT_ID in .env."
            )

        try:
            payload = verify_google_id_token(value, settings.GOOGLE_CLIENT_ID)
        except ImportError as exc:
            raise APIException(
                "Google sign-in dependency is missing. Install backend requirements."
            ) from exc
        except Exception as exc:
            raise serializers.ValidationError(
                "Google ID token is invalid or expired."
            ) from exc

        if not payload.get("sub"):
            raise serializers.ValidationError("Google account ID is missing.")
        if not payload.get("email") or payload.get("email_verified") is not True:
            raise serializers.ValidationError(
                "Google must provide a verified email address."
            )
        if payload.get("iss") not in (
            "accounts.google.com",
            "https://accounts.google.com",
        ):
            raise serializers.ValidationError("Google token issuer is invalid.")

        self.context["google_payload"] = payload
        return value

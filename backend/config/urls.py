
"""
URL configuration for config project.
"""

from django.contrib import admin
from django.urls import include, path
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/accounts/", include("apps.accounts.urls")),
    path("api/tickets/", include("apps.tickets.urls")),
    path("api/ai/", include("apps.ai_classifier.urls")),
    path("api/faq/", include("apps.faq.urls")),
    path("api/notifications/", include("apps.notifications.urls")),
    path("api/attachments/", include("apps.attachments.urls")),
    path("api/feedback/", include("apps.feedback.urls")),
    path("api/admin/analytics/", include("apps.analytics.urls")),
]
if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT,
    )

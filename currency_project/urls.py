
from django.contrib import admin
from django.urls import path
from tracker import views

urlpatterns = [
    path('admin/', admin.site.urls),

    # Homepage
    path('', views.dashboard, name='dashboard'),

    # Existing APIs
    path('api/rates/', views.get_rates, name='get_rates'),
    path('api/convert/', views.convert_currency, name='convert_currency'),
    path('api/currencies/', views.get_currencies, name='get_currencies'),

    # New APIs
    path('api/history/', views.get_conversion_history, name='get_conversion_history'),
    path('api/alerts/', views.currency_alerts, name='currency_alerts'),
    path('api/alerts/<int:alert_id>/', views.delete_currency_alert, name='delete_currency_alert'),
    path('api/historical/', views.get_historical_rates, name='get_historical_rates'),
]

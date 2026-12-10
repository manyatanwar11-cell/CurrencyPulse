from decimal import Decimal, InvalidOperation

from django.shortcuts import render
from django.utils.dateparse import parse_date
from django.db import DatabaseError

from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

from .models import (
    CurrencyRate,
    ConversionHistory,
    CurrencyAlert
)

from .serializers import (
    CurrencyRateSerializer,
    ConversionHistorySerializer,
    CurrencyAlertSerializer
)

from .services import (
    fetch_latest_rates,
    save_rates,
    fetch_historical_rates
)


# 1. Get latest exchange rates
@api_view(['GET'])
def get_rates(request):
    base = request.query_params.get('base', 'USD').upper()
    quotes_param = request.query_params.get('quotes', 'INR,EUR')

    quotes = [
        currency.strip().upper()
        for currency in quotes_param.split(',')
        if currency.strip()
    ]

    if len(base) != 3 or not base.isalpha():
        return Response(
            {"error": "Invalid base currency."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if not quotes or any(
        len(currency) != 3 or not currency.isalpha()
        for currency in quotes
    ):
        return Response(
            {"error": "Invalid target currencies."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if base in quotes:
        return Response(
            {"error": "Base and target currencies must differ."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        data = fetch_latest_rates(base, quotes)
        saved_rates = save_rates(data)

        serializer = CurrencyRateSerializer(
            saved_rates,
            many=True
        )

        return Response({
            "base_currency": base,
            "rates": serializer.data
        })

    except (DatabaseError, InvalidOperation):
        return Response(
            {"error": "Unable to save exchange rates."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    except Exception:
        return Response(
            {"error": "Unable to fetch exchange rates. Please try again."},
            status=status.HTTP_502_BAD_GATEWAY
        )


# 2. Currency conversion
@api_view(['GET'])
def convert_currency(request):
    from_currency = request.query_params.get(
        'from', 'USD'
    ).upper()

    to_currency = request.query_params.get(
        'to', 'INR'
    ).upper()

    amount_param = request.query_params.get('amount', '1')

    if (
        len(from_currency) != 3
        or not from_currency.isalpha()
        or len(to_currency) != 3
        or not to_currency.isalpha()
    ):
        return Response(
            {"error": "Invalid currency code."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        amount = Decimal(amount_param)

        if not amount.is_finite() or amount < 0:
            raise InvalidOperation

    except (InvalidOperation, TypeError, ValueError):
        return Response(
            {"error": "Enter a valid non-negative amount."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if from_currency == to_currency:
        return Response({
            "from_currency": from_currency,
            "to_currency": to_currency,
            "amount": str(amount),
            "exchange_rate": "1",
            "converted_amount": str(amount)
        })

    try:
        data = fetch_latest_rates(
            from_currency,
            [to_currency]
        )

        if not data:
            return Response(
                {"error": "Exchange rate not available."},
                status=status.HTTP_404_NOT_FOUND
            )

        rate = Decimal(str(data[0]['rate']))
        converted_amount = amount * rate
        ConversionHistory.objects.create(
    from_currency=from_currency,
    to_currency=to_currency,
    amount=amount,
    converted_amount=converted_amount,
    exchange_rate=rate
)

        return Response({
            "from_currency": from_currency,
            "to_currency": to_currency,
            "amount": str(amount),
            "exchange_rate": str(rate),
            "converted_amount": str(converted_amount),
            "date": data[0]['date']
        })

    except Exception:
        return Response(
            {"error": "Currency conversion failed."},
            status=status.HTTP_502_BAD_GATEWAY
        )


# 3. List available currencies
@api_view(['GET'])
def get_currencies(request):
    currencies = [
        {"code": "USD", "name": "US Dollar"},
        {"code": "INR", "name": "Indian Rupee"},
        {"code": "EUR", "name": "Euro"},
        {"code": "GBP", "name": "British Pound"},
        {"code": "JPY", "name": "Japanese Yen"},
        {"code": "AUD", "name": "Australian Dollar"},
        {"code": "CAD", "name": "Canadian Dollar"},
        {"code": "CHF", "name": "Swiss Franc"},
        {"code": "CNY", "name": "Chinese Yuan"},
        {"code": "SGD", "name": "Singapore Dollar"},
    ]

    return Response({
        "currencies": currencies
    })

# 4. CurrencyPulse Dashboard Homepage
def dashboard(request):
    return render(request, 'dashboard.html')

# 5. Conversion History API
@api_view(['GET'])
def get_conversion_history(request):

    history = ConversionHistory.objects.all()[:50]

    serializer = ConversionHistorySerializer(
        history,
        many=True
    )

    return Response({
        "history": serializer.data
    })
# 6. Currency Alerts API
@api_view(['GET', 'POST'])
def currency_alerts(request):

    if request.method == 'GET':

        alerts = CurrencyAlert.objects.all()

        serializer = CurrencyAlertSerializer(
            alerts,
            many=True
        )

        return Response({
            "alerts": serializer.data
        })

    data = request.data

    base = str(data.get('base_currency', '')).upper()
    target = str(data.get('target_currency', '')).upper()
    condition = data.get('condition')
    target_rate = data.get('target_rate')

    if (
        len(base) != 3 or not base.isalpha()
        or len(target) != 3 or not target.isalpha()
        or base == target
    ):
        return Response(
            {"error": "Enter valid, different currency codes."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if condition not in ['above', 'below']:
        return Response(
            {"error": "Condition must be above or below."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        rate = Decimal(str(target_rate))

        if not rate.is_finite() or rate <= 0:
            raise InvalidOperation

    except (InvalidOperation, TypeError, ValueError):
        return Response(
            {"error": "Enter a valid positive target rate."},
            status=status.HTTP_400_BAD_REQUEST
        )

    alert = CurrencyAlert.objects.create(
        base_currency=base,
        target_currency=target,
        condition=condition,
        target_rate=rate
    )

    serializer = CurrencyAlertSerializer(alert)

    return Response(
        serializer.data,
        status=status.HTTP_201_CREATED
    )


# 7. Delete a Currency Alert
@api_view(['DELETE'])
def delete_currency_alert(request, alert_id):

    try:
        alert = CurrencyAlert.objects.get(id=alert_id)
    except CurrencyAlert.DoesNotExist:
        return Response(
            {"error": "Alert not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    alert.delete()

    return Response({
        "message": "Alert deleted successfully."
    })
# 8. Historical Exchange Rates API
@api_view(['GET'])
def get_historical_rates(request):

    base = request.query_params.get('base', 'USD').upper()
    quote = request.query_params.get('quote', 'INR').upper()

    start = request.query_params.get('from')
    end = request.query_params.get('to')

    if (
        len(base) != 3 or not base.isalpha()
        or len(quote) != 3 or not quote.isalpha()
        or base == quote
    ):
        return Response(
            {"error": "Invalid currency codes."},
            status=status.HTTP_400_BAD_REQUEST
        )

    start_date = parse_date(start) if start else None
    end_date = parse_date(end) if end else None

    if not start_date or not end_date or start_date > end_date:
        return Response(
            {"error": "Provide valid from and to dates."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if (end_date - start_date).days > 3650:
        return Response(
            {"error": "Date range cannot exceed 10 years."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        data = fetch_historical_rates(
            base, quote, start, end
        )

        return Response({
            "base_currency": base,
            "target_currency": quote,
            "history": data
        })

    except Exception:
        return Response(
            {"error": "Unable to retrieve historical rates."},
            status=status.HTTP_502_BAD_GATEWAY
        )


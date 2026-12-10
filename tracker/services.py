
import requests
from decimal import Decimal
from .models import CurrencyRate

API_BASE = "https://api.frankfurter.dev/v2"


def fetch_latest_rates(base, quotes):
    """
    Fetch the latest available exchange rates.
    """
    url = f"{API_BASE}/rates"

    params = {
        "base": base.upper(),
        "quotes": ",".join(
            currency.upper() for currency in quotes
        )
    }

    response = requests.get(url, params=params, timeout=15)
    response.raise_for_status()

    return response.json()


def save_rates(data):
    """
    Save fetched exchange rates into the database.
    """
    saved = []

    for item in data:
        rate_obj, created = CurrencyRate.objects.update_or_create(
            base_currency=item["base"],
            target_currency=item["quote"],
            rate_date=item["date"],
            defaults={
                "rate": Decimal(str(item["rate"]))
            }
        )

        saved.append(rate_obj)

    return saved


def fetch_historical_rates(base, quote, start, end):
    """
    Fetch historical exchange rates for a date range.
    """
    url = f"{API_BASE}/rates"

    params = {
        "base": base.upper(),
        "quotes": quote.upper(),
        "from": start,
        "to": end
    }

    response = requests.get(url, params=params, timeout=20)
    response.raise_for_status()

    return response.json()

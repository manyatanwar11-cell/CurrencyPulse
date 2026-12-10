
from django.db import models


class CurrencyRate(models.Model):
    base_currency = models.CharField(max_length=3)
    target_currency = models.CharField(max_length=3)
    rate = models.DecimalField(max_digits=18, decimal_places=6)
    rate_date = models.DateField()
    fetched_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=[
                    'base_currency',
                    'target_currency',
                    'rate_date'
                ],
                name='unique_currency_rate_per_day'
            )
        ]
        ordering = ['-rate_date']

    def __str__(self):
        return f"{self.base_currency} to {self.target_currency}: {self.rate}"


class ConversionHistory(models.Model):
    from_currency = models.CharField(max_length=3)
    to_currency = models.CharField(max_length=3)
    amount = models.DecimalField(max_digits=18, decimal_places=4)
    converted_amount = models.DecimalField(max_digits=18, decimal_places=4)
    exchange_rate = models.DecimalField(max_digits=18, decimal_places=6)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.from_currency} to {self.to_currency}"


class CurrencyAlert(models.Model):
    CONDITION_CHOICES = [
        ('above', 'Above'),
        ('below', 'Below'),
    ]

    base_currency = models.CharField(max_length=3)
    target_currency = models.CharField(max_length=3)
    target_rate = models.DecimalField(max_digits=18, decimal_places=6)
    condition = models.CharField(
        max_length=5,
        choices=CONDITION_CHOICES
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.base_currency}/{self.target_currency} {self.condition} {self.target_rate}"

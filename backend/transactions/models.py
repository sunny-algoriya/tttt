from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
import hashlib

import os
from io import BytesIO

from django.conf import settings
from django.core.files.base import ContentFile
from django.db import models
from PIL import Image

# Logos are normalized to a uniform 100x50 rectangle. Anything that doesn't
# fit that aspect ratio is letterboxed onto a white background.
LOGO_SIZE = (100, 50)


def _normalize_logo(file_obj):
    """Resize the uploaded image to fit inside LOGO_SIZE preserving aspect
    ratio, then paste it centered on a white canvas of exactly LOGO_SIZE.
    Returns a (filename, ContentFile) pair ready to be written back to the
    storage backend."""
    img = Image.open(file_obj)
    # Drop EXIF orientation surprises before measuring.
    img.load()
    if img.mode in ("RGBA", "LA", "P"):
        img = img.convert("RGBA")
    else:
        img = img.convert("RGB")

    target_w, target_h = LOGO_SIZE
    ratio = min(target_w / img.width, target_h / img.height)
    new_size = (max(1, int(img.width * ratio)), max(1, int(img.height * ratio)))
    img = img.resize(new_size, Image.LANCZOS)

    canvas = Image.new("RGB", LOGO_SIZE, (255, 255, 255))
    offset = (
        (target_w - new_size[0]) // 2,
        (target_h - new_size[1]) // 2,
    )
    if img.mode == "RGBA":
        canvas.paste(img, offset, mask=img.split()[3])
    else:
        canvas.paste(img, offset)

    buffer = BytesIO()
    canvas.save(buffer, format="PNG", optimize=True)
    return buffer.getvalue()


class Transaction(models.Model):

    class TransactionType(models.TextChoices):
        INCOME = "income"
        EXPENSE = "expense"
        TRANSFER = "transfer"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="transactions"
    )

    account = models.ForeignKey(
        "accounts.Account",
        on_delete=models.CASCADE,
        related_name="transactions"
    )

    # 🔥 WHO PAID (critical)
    paid_by = models.ForeignKey(
        "people.Person",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        help_text="Null = user paid"
    )
    purpose = models.CharField(
        max_length=20,
        choices=[
            ("personal", "Personal Expense"),
            ("split", "Split Expense"),
            ("gift", "Gift / No Settlement"),
            ("transfer", "Money Movement"),
        ],
        default="personal"
    )

    txn_type = models.CharField(max_length=20, choices=TransactionType.choices)
    txn_date = models.DateField()
    description = models.TextField(blank=True)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    ref_no = models.CharField(max_length=100, blank=True, null=True)
    hash = models.CharField(max_length=32, unique=True, blank=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-txn_date", "-id"]

    def clean(self):
        if self.amount <= 0:
            raise ValidationError("Amount must be positive")

    def generate_hash(self):
        raw = f"{self.txn_date}|{self.amount}|{self.description}|{self.ref_no}"
        return hashlib.md5(raw.encode()).hexdigest()

    def save(self, *args, **kwargs):
        self.hash = self.generate_hash()
        self.full_clean()
        super().save(*args, **kwargs)

    @property
    def is_split(self):
        return self.items.exists()

class Split(models.Model):
    """
    Explicit representation of how a transaction is split between people.

    For expense "purpose=split" transactions, each SplitItem represents how much
    each person owes (consumer side). `person=None` means the current user ("You").
    """

    transaction = models.OneToOneField(
        "Transaction",
        on_delete=models.CASCADE,
        related_name="split",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]


class SplitItem(models.Model):
    split = models.ForeignKey(
        Split,
        on_delete=models.CASCADE,
        related_name="items",
    )

    # Null = user's own share ("You")
    person = models.ForeignKey(
        "people.Person",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )

    amount = models.DecimalField(max_digits=12, decimal_places=2)

    def clean(self):
        if self.amount <= 0:
            raise ValidationError("Split item amount must be positive")

class TransactionParticipant(models.Model):
    transaction = models.ForeignKey(
        Transaction,
        on_delete=models.CASCADE,
        related_name="participants"
    )

    person = models.ForeignKey(
        "people.Person",
        on_delete=models.CASCADE
    )

    class Meta:
        unique_together = ("transaction", "person")

class TransactionItem(models.Model):
    transaction = models.ForeignKey(
        Transaction,
        on_delete=models.CASCADE,
        related_name="items"
    )

    person = models.ForeignKey(
        "people.Person",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        help_text="Null = user's own share"
    )

    name = models.CharField(max_length=100, blank=True)

    amount = models.DecimalField(max_digits=12, decimal_places=2)

    category = models.ForeignKey(
        "category.Category",
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )

    subcategory = models.ForeignKey(
        "category.SubCategory",
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )

    shared_with = models.ManyToManyField(
        "people.Person",
        blank=True,
        related_name="shared_transaction_items",
        help_text="Participants sharing this line item (expenses). "
        "Transfers still use `person` for a single counterparty per row.",
    )

    def clean(self):
        if self.amount <= 0:
            raise ValidationError("Item amount must be positive")


class Application(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="applications")

    name = models.CharField(max_length=100)
    logo = models.ImageField(upload_to="applications/logos/", null=True, blank=True)

    def _logo_changed(self):
        """Returns True if the current `logo` is a freshly uploaded file
        rather than the already-normalized image stored on disk."""
        if not self.logo:
            return False
        if self.pk is None:
            return True
        old = type(self).objects.filter(pk=self.pk).only("logo").first()
        if old is None:
            return True
        return (old.logo.name or "") != (self.logo.name or "")

    def save(self, *args, **kwargs):
        if self._logo_changed():
            try:
                content = _normalize_logo(self.logo)
            except Exception:
                content = None
            if content is not None:
                base, _ = os.path.splitext(os.path.basename(self.logo.name))
                # Force .png since we always write PNG bytes.
                new_name = f"{base or 'logo'}.png"
                self.logo.save(new_name, ContentFile(content), save=False)

        super().save(*args, **kwargs)
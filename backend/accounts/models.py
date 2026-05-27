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


class Account(models.Model):
    ACCOUNT_TYPES = [
        ('bank', 'Bank'),
        ('wallet', 'Wallet'),
        ('credit_card', 'Credit Card'),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="accounts")

    name = models.CharField(max_length=100)
    account_type = models.CharField(max_length=20, choices=ACCOUNT_TYPES)
    credit_limit = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    statement_day = models.IntegerField(null=True, blank=True)
    due_days = models.IntegerField(default=20)
    logo = models.ImageField(upload_to="accounts/logos/", null=True, blank=True)
    is_default = models.BooleanField(default=False)
    is_mine = models.BooleanField(default=False)
    class Meta:
        # Default account first, then the rest alphabetically by name.
        ordering = ["-is_default", "name"]

    def __str__(self):
        return f"{self.name} ({self.account_type})"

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

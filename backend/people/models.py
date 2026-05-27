import os
from io import BytesIO

from django.conf import settings
from django.core.files.base import ContentFile
from django.db import models
from PIL import Image

avatar_size = (50, 50)


def _normalize_avatar(file_obj):
    """Resize the uploaded image to fit inside avatar_size preserving aspect
    ratio, then paste it centered on a white canvas of exactly avatar_size.
    Returns a (filename, ContentFile) pair ready to be written back to the
    storage backend."""
    img = Image.open(file_obj)
    # Drop EXIF orientation surprises before measuring.
    img.load()
    if img.mode in ("RGBA", "LA", "P"):
        img = img.convert("RGBA")
    else:
        img = img.convert("RGB")

    target_w, target_h = avatar_size
    ratio = min(target_w / img.width, target_h / img.height)
    new_size = (max(1, int(img.width * ratio)), max(1, int(img.height * ratio)))
    img = img.resize(new_size, Image.LANCZOS)

    canvas = Image.new("RGB", avatar_size, (255, 255, 255))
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

class Person(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="persons")
    name = models.CharField(max_length=255)
    avatar = models.ImageField(upload_to="people/avatars/", null=True, blank=True)
    def __str__(self):
        return self.name
    
    def _avatar_changed(self):
        """Returns True if the current `avatar` is a freshly uploaded file
        rather than the already-normalized image stored on disk."""
        if not self.avatar:
            return False
        if self.pk is None:
            return True
        old = type(self).objects.filter(pk=self.pk).only("avatar").first()
        if old is None:
            return True
        return (old.avatar.name or "") != (self.avatar.name or "")

    def save(self, *args, **kwargs):
        if self._avatar_changed():
            try:
                content = _normalize_avatar(self.avatar)  # pyright: ignore[reportUndefinedVariable]
            except Exception:
                content = None
            if content is not None:
                base, _ = os.path.splitext(os.path.basename(self.avatar.name))
                # Force .png since we always write PNG bytes.
                new_name = f"{base or 'avatar'}.png"
                self.avatar.save(new_name, ContentFile(content), save=False)

        super().save(*args, **kwargs)
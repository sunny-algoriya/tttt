import os
from io import BytesIO

from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from PIL import Image

PRODUCT_IMAGE_CANVAS_SIZE = (1000, 1000)
ALLOWED_PRODUCT_IMAGE_FORMAT = "PNG"


def validate_png_product_image(image_field_file) -> None:
    """Reject non-PNG uploads before processing."""
    if not image_field_file:
        return

    name = getattr(image_field_file, "name", "") or ""
    if name and not name.lower().endswith(".png"):
        raise ValidationError("Product images must be PNG files (.png).")

    try:
        image_field_file.seek(0)
        with Image.open(image_field_file) as img:
            if img.format != ALLOWED_PRODUCT_IMAGE_FORMAT:
                raise ValidationError(
                    "Product images must be PNG format with transparency support."
                )
        image_field_file.seek(0)
    except ValidationError:
        raise
    except Exception as exc:
        raise ValidationError("Invalid or corrupted PNG image.") from exc


def normalize_product_image(image_field_file) -> ContentFile:
    """
    Fit image inside 1000×1000, center on transparent canvas, output PNG.
    """
    image_field_file.seek(0)
    with Image.open(image_field_file) as img:
        if img.format != ALLOWED_PRODUCT_IMAGE_FORMAT:
            raise ValidationError(
                "Product images must be PNG format with transparency support."
            )
        rgba = img.convert("RGBA")
        rgba.thumbnail(PRODUCT_IMAGE_CANVAS_SIZE, Image.Resampling.LANCZOS)

        canvas = Image.new("RGBA", PRODUCT_IMAGE_CANVAS_SIZE, (0, 0, 0, 0))
        offset_x = (PRODUCT_IMAGE_CANVAS_SIZE[0] - rgba.width) // 2
        offset_y = (PRODUCT_IMAGE_CANVAS_SIZE[1] - rgba.height) // 2
        canvas.paste(rgba, (offset_x, offset_y), rgba)

        buffer = BytesIO()
        canvas.save(buffer, format="PNG", optimize=True)
        buffer.seek(0)

    base_name = os.path.splitext(getattr(image_field_file, "name", "product") or "product")[
        0
    ]
    return ContentFile(buffer.getvalue(), name=f"{base_name}.png")

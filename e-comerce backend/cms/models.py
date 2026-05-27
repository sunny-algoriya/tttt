from django.db import models
from django.utils.text import slugify

from cms.html_sanitize import sanitize_page_html


class HeroSlide(models.Model):
    """Main hero carousel / slider ads."""

    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    discount_percent = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        help_text="Optional badge, e.g. 30 for “30% Sale Off”.",
    )
    discount_label_line1 = models.CharField(max_length=40, default="Sale", blank=True)
    discount_label_line2 = models.CharField(max_length=40, default="Off", blank=True)
    image = models.ImageField(upload_to="hero/slides/")
    button_text = models.CharField(max_length=80, default="Shop Now")
    link_url = models.CharField(
        max_length=500,
        default="/shop-with-sidebar",
        help_text="Internal path or full URL.",
    )
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("sort_order", "-id")
        verbose_name = "Hero slide"
        verbose_name_plural = "Hero slides"

    def __str__(self):
        return self.title


class ContentPage(models.Model):
    """CMS pages (Privacy Policy, Terms, etc.) with HTML body from admin editor."""

    slug = models.SlugField(max_length=120, unique=True)
    title = models.CharField(max_length=255)
    body = models.TextField(help_text="HTML content from the admin editor.")
    is_published = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("title",)
        verbose_name = "Content page"
        verbose_name_plural = "Content pages"

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.title)
        if self.body:
            self.body = sanitize_page_html(self.body)
        super().save(*args, **kwargs)


class FooterColumn(models.Model):
    title = models.CharField(max_length=100)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("sort_order", "title")
        verbose_name = "Footer column"
        verbose_name_plural = "Footer columns"

    def __str__(self):
        return self.title


class FooterLink(models.Model):
    column = models.ForeignKey(
        FooterColumn,
        on_delete=models.CASCADE,
        related_name="links",
    )
    label = models.CharField(max_length=120)
    page = models.ForeignKey(
        ContentPage,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="footer_links",
        help_text="Link to a CMS page (preferred).",
    )
    external_url = models.CharField(
        max_length=500,
        blank=True,
        help_text="Use when not linking a CMS page (path or full URL).",
    )
    open_in_new_tab = models.BooleanField(default=False)
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("sort_order", "label")
        verbose_name = "Footer link"
        verbose_name_plural = "Footer links"

    def __str__(self):
        return self.label

    @property
    def href(self):
        if self.page_id:
            return f"/pages/{self.page.slug}"
        return self.external_url.strip() or "#"


class HomePromoBanner(models.Model):
    """Homepage promo strip: one large + up to two compact banners."""

    class Layout(models.TextChoices):
        FEATURED = "featured", "Large featured"
        COMPACT = "compact", "Compact"

    class AccentColor(models.TextChoices):
        BLUE = "blue", "Blue"
        TEAL = "teal", "Teal"
        ORANGE = "orange", "Orange"

    class Align(models.TextChoices):
        LEFT = "left", "Left"
        RIGHT = "right", "Right"

    layout = models.CharField(
        max_length=20,
        choices=Layout.choices,
        default=Layout.COMPACT,
    )
    eyebrow = models.CharField(max_length=255, blank=True)
    headline = models.CharField(max_length=255)
    headline_highlight = models.CharField(max_length=80, blank=True)
    description = models.TextField(blank=True)
    promo_line = models.CharField(max_length=120, blank=True)
    button_text = models.CharField(max_length=80, default="Buy Now")
    link_url = models.CharField(max_length=500, default="/shop-with-sidebar")
    image = models.ImageField(upload_to="hero/promo-banners/")
    background_color = models.CharField(max_length=20, default="#F5F5F7")
    accent_color = models.CharField(
        max_length=20,
        choices=AccentColor.choices,
        default=AccentColor.BLUE,
    )
    text_align = models.CharField(
        max_length=10,
        choices=Align.choices,
        default=Align.LEFT,
    )
    image_align = models.CharField(
        max_length=10,
        choices=Align.choices,
        default=Align.RIGHT,
    )
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("sort_order", "-id")
        verbose_name = "Home promo banner"
        verbose_name_plural = "Home promo banners"

    def __str__(self):
        return self.headline


class HeroPromoCard(models.Model):
    """Side promo tiles (up to two shown on homepage)."""

    title = models.CharField(max_length=255)
    subtitle = models.CharField(
        max_length=120,
        default="limited time offer",
        blank=True,
    )
    price = models.DecimalField(max_digits=10, decimal_places=2)
    compare_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
    )
    image = models.ImageField(upload_to="hero/promos/")
    link_url = models.CharField(
        max_length=500,
        default="/shop-with-sidebar",
        help_text="Internal path or full URL.",
    )
    sort_order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("sort_order", "-id")
        verbose_name = "Hero promo card"
        verbose_name_plural = "Hero promo cards"

    def __str__(self):
        return self.title

from rest_flex_fields import FlexFieldsModelSerializer

from settings_app.models import SiteSetting


class SiteSettingSerializer(FlexFieldsModelSerializer):
    class Meta:
        model = SiteSetting
        fields = (
            "id",
            "site_name",
            "logo",
            "favicon",
            "contact_email",
            "enquiry_email",
            "phone_number",
            "address",
            "facebook_url",
            "instagram_url",
            "twitter_url",
            "linkedin_url",
            "is_active",
            "created_at",
        )

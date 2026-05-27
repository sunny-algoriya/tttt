from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0007_normalize_default_accounts"),
    ]

    operations = [
        migrations.RemoveConstraint(
            model_name="account",
            name="unique_default_account_per_user",
        ),
    ]


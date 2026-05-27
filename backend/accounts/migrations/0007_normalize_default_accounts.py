from django.db import migrations


def normalize_defaults(apps, schema_editor):
    Account = apps.get_model("accounts", "Account")

    # For any user with multiple defaults, keep the newest one and clear others.
    user_ids = (
        Account.objects.filter(is_default=True)
        .values_list("user_id", flat=True)
        .distinct()
    )
    for user_id in user_ids:
        defaults = list(
            Account.objects.filter(user_id=user_id, is_default=True)
            .order_by("-id")
            .values_list("id", flat=True)
        )
        if len(defaults) <= 1:
            continue
        keep_id = defaults[0]
        Account.objects.filter(user_id=user_id, is_default=True).exclude(
            id=keep_id
        ).update(is_default=False)


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0006_account_default_ordering_and_constraint"),
    ]

    operations = [
        migrations.RunPython(normalize_defaults, migrations.RunPython.noop),
    ]


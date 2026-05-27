from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("people", "0001_initial"),
        ("transactions", "0008_application"),
    ]

    operations = [
        migrations.AddField(
            model_name="transactionitem",
            name="shared_with",
            field=models.ManyToManyField(
                blank=True,
                help_text="Participants sharing this line item (expenses). Transfers still use `person` for a single counterparty per row.",
                related_name="shared_transaction_items",
                to="people.person",
            ),
        ),
    ]

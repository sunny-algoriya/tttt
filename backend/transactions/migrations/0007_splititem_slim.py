from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("transactions", "0006_split_models"),
    ]

    operations = [
        migrations.RemoveField(model_name="splititem", name="name"),
        migrations.RemoveField(model_name="splititem", name="category"),
        migrations.RemoveField(model_name="splititem", name="subcategory"),
    ]


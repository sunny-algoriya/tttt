from django.db import models
from datetime import datetime
from decimal import Decimal, InvalidOperation


class TimeStampMixin(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class AuditMixin(models.Model):
    created_by = models.ForeignKey(
        "users.User",
        on_delete=models.SET_NULL,
        related_name="created_%(class)ss",
        null=True,
        blank=True,
    )
    updated_by = models.ForeignKey(
        "users.User",
        on_delete=models.SET_NULL,
        related_name="updated_%(class)ss",
        null=True,
        blank=True,
    )

    class Meta:
        abstract = True


def safe_parse_date(value):
    if not value or str(value).strip() == "":
        return None
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError:
        try:
            return datetime.strptime(value, "%d-%m-%Y").date()
        except ValueError:
            return None
        
def safe_decimal(value):
    if isinstance(value, str):
        value = value.replace(",", "").strip()
    try:
        return Decimal(value)
    except (InvalidOperation, TypeError, ValueError):
        return None


    @classmethod
    def create_from_uploaded(cls, uploaded_doc, data):
        from autofill.models import Rider, WorkManEmployee

        field_data = {}
        model_fields = {f.name: f for f in cls._meta.fields}

        for field in AUTOFILL_SCHEMAS.get(cls.schema_key, []):
            if field not in model_fields:
                continue

            value = data.get(field)
            model_field = model_fields[field]

            # Normalization logic
            if hasattr(cls, f"normalize_{field}"):
                value = getattr(cls, f"normalize_{field}")(value)
            elif field.endswith("_date") or field in ("valid_till",):
                value = safe_parse_date(value)
            elif isinstance(model_field, models.DecimalField):
                value = safe_decimal(value)

            field_data[field] = value

        # Extract nested data
        riders_data = data.get("riders", [])
        workman_employees_data = data.get("workman_employees", [])

        # Create main instance
        instance = cls.objects.create(uploaded_document=uploaded_doc, **field_data)

        # Create riders
        for rider_data in riders_data:
            name = rider_data.get("name", "").strip()
            amount = safe_decimal(rider_data.get("premium"))

            if not name:
                continue  

            Rider.objects.create(
                uploaded_document=uploaded_doc,
                rider=name,
                amount=amount,
                additional_notes=rider_data.get("additional_notes", "")
            )

        # Create workman employees
        for emp_data in workman_employees_data:
            occupation = emp_data.get("description") or emp_data.get("type", "").strip()
            number = emp_data.get("no_of_employees") or emp_data.get("number_of_employees")
            wage = safe_decimal(emp_data.get("salary_per_month"))

            if not occupation or number is None or wage is None:
                continue 

            created_emp = WorkManEmployee.objects.create(
                uploaded_document=uploaded_doc,
                occupation=occupation,
                number_of_employees=number,
                monthly_wage=wage,
            )


        return instance
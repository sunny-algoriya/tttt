from django.db import models

from core.mixins import TimeStampMixin, AuditMixin

class BaseModel(TimeStampMixin, AuditMixin):
    class Meta:
        abstract = True

class CustomPermission(models.Model):
    class Meta:
        managed = False
        default_permissions = ()
        permissions = []

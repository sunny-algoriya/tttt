from rest_framework.permissions import BasePermission

from core.exceptions import ActionNotAllowed


class ActionPermissions(BasePermission):
    """
    Permission class that checks permissions based on viewset's action.
    """

    perms_map = {
        "list": ["%(app_label)s.view_%(model_name)s"],
        "retrieve": ["%(app_label)s.view_%(model_name)s"],
        "create": ["%(app_label)s.add_%(model_name)s"],
        "update": ["%(app_label)s.change_%(model_name)s"],
        "partial_update": ["%(app_label)s.change_%(model_name)s"],
        "destroy": ["%(app_label)s.delete_%(model_name)s"],
        "import_data": ["%(app_label)s.import_%(model_name)s"],
        "export_data": ["%(app_label)s.export_%(model_name)s"],
    }

    def get_perms_map(self, view):
        if hasattr(view, "perms_map"):
            return view.perms_map
        return self.perms_map

    def get_required_permissions(self, view, model_cls):
        kwargs = {
            "app_label": model_cls._meta.app_label,
            "model_name": model_cls._meta.model_name,
        }
        perms_map = self.get_perms_map(view)
        if view.action not in perms_map:
            raise ActionNotAllowed(view.action)
        return [perm % kwargs for perm in perms_map[view.action]]

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        queryset = view.get_queryset()
        perms = self.get_required_permissions(view, queryset.model)
        print(perms)
        return request.user.has_perms(perms)


class ObjectPermissions(BasePermission):
    def has_object_permission(self, request, view, obj):
        user = request.user
        if not user or not user.is_authenticated:
            return False

        if user.is_superuser or not hasattr(obj, "owner"):
            return True

        return obj.owner == user or self.is_superior(user, obj.owner)

    def is_superior(self, user, owner):
        current = owner.reports_to
        while current:
            if current == user:
                return True
            current = current.reports_to
        return False

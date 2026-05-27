def get_permission_name(permission) -> str:
    permission_types = {
        "view": "View",
        "add": "Create",
        "change": "Edit",
        "delete": "Delete",
        "import": "Import",
        "export": "Export",
        "manage": "Manage",
    }

    for action, name in permission_types.items():
        if permission.codename.startswith(action):
            return name

    return permission.name.title()


def format_permissions(permissions) -> list[dict]:
    data = {}
    for permission in permissions:
        model = permission.content_type.model_class()
        module_name = (
            model._meta.verbose_name_plural if model else permission.content_type.model
        ).title()
        # Handle custom permissions
        if permission.content_type.model == "custompermission":
            module_name = permission.codename.split("_")[-1].title()

        if module_name not in data:
            data[module_name] = {"module_name": module_name, "actions": []}
        data[module_name]["actions"].append(
            {"id": permission.id, "name": get_permission_name(permission)}
        )
    return list(data.values())


def format_permissions_for_casl(permissions) -> list[dict]:
    data = {}
    for permission in permissions:
        module_name = permission.content_type.name.replace(" ", "_")
        # Handle custom permissions
        if permission.content_type.model == "custompermission":
            module_name = permission.codename.split("_")[-1]

        if module_name not in data:
            data[module_name] = {"module_name": module_name, "actions": []}
        data[module_name]["actions"].append(get_permission_name(permission).lower())

    return list(data.values())

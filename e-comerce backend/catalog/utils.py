def format_variant_label(attributes: dict, sku: str) -> str:
    if attributes:
        return ", ".join(f"{name}: {value}" for name, value in attributes.items())
    return sku

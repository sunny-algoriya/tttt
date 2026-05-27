from django.db.models import TextChoices


class RecordType(TextChoices):
    LEADS = "leads"
    ACCOUNTS = "accounts"
    POLICIES = "policies"
    CLAIMS = "claims"
    EMAILS = "emails"
    RENEWALS = "renewals"


class Salutation(TextChoices):
    MR = "mr."
    MRS = "mrs."
    MS = "ms."
    DR = "dr."


class Gender(TextChoices):
    MALE = "male"
    FEMALE = "female"
    OTHER = "other"

class FUEL_TYPE_CHOICES(TextChoices):
    PETROL = "PETROL", "Petrol"
    DIESEL = "DIESEL", "Diesel"
    CNG = "CNG", "CNG"
    ELECTRIC = "ELECTRIC", "Electric"
    HYBRID = "HYBRID", "Hybrid"

class MaritalStatus(TextChoices):
    SINGLE = "single"
    MARRIED = "married"
    DIVORCED = "divorced"
    WIDOWED = "widowed"

class CoverType(TextChoices):
    INDIVIDUAL= "Individual"
    FAMILY_FLOATER= "Family Floater"
    PARENT_INDIVIDUAL= "Parent (Individual)"
    PARENT_FLOATER= "Parent (Floater)"
    GROUP= "Group"
    MULTI_INDIVIDUAL= "Multi Individual"

class Education(TextChoices):
    PRIMARY = "primary"
    SECONDARY = "secondary"
    GRADUATE = "graduate"
    POST_GRADUATE = "post_graduate"
    PHD = "phd"
    OTHER = "other"


class Relationship(TextChoices):
    SELF = "self"
    SPOUSE = "spouse"
    CHILD = "child"
    PARENT = "parent"
    SIBLING = "sibling"
    EMPLOYEE = "employee"
    OTHER = "other"


class Industry(TextChoices):
    AGRICULTURE = "agriculture"
    MANUFACTURING = "manufacturing"
    CONSTRUCTION = "construction"
    RETAIL = "retail"
    TRANSPORTATION = "transportation"
    INFORMATION_TECHNOLOGY = "information_technology"
    FINANCE = "finance"
    REAL_ESTATE = "real_estate"
    HEALTHCARE = "healthcare"
    EDUCATION = "education"
    HOSPITALITY = "hospitality"
    ENTERTAINMENT = "entertainment"
    TELECOMMUNICATIONS = "telecommunications"
    ENERGY = "energy"
    MINING = "mining"
    LEGAL_SERVICES = "legal_services"
    CONSULTING = "consulting"
    ADVERTISING = "advertising"
    MEDIA = "media"
    PHARMACEUTICAL = "pharmaceutical"
    AUTOMOTIVE = "automotive"
    AEROSPACE = "aerospace"
    FOOD_BEVERAGE = "food_beverage"
    TEXTILE = "textile"
    INSURANCE = "insurance"
    LOGISTICS = "logistics"
    BIOTECHNOLOGY = "biotechnology"
    ENVIRONMENTAL_SERVICES = "environmental_services"
    OTHER = "other"

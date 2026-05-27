from django.db import models
from core import CoverType, Salutation, Gender, Relationship,FUEL_TYPE_CHOICES
from django.contrib.postgres.fields import ArrayField
from core.models import BaseModel
from django.core.exceptions import FieldDoesNotExist


class AbstractFields(BaseModel):
    name = models.CharField(max_length=255, blank=True)

    assigned_to = models.ForeignKey(
        "users.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    category = models.ForeignKey(
        "products.Category",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
    )
    sub_category = models.ForeignKey(
        "products.SubCategory",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
    )

    insurer = models.ForeignKey(
        "insurers.Insurer",
        on_delete=models.CASCADE,
    )

    product_insurer = models.CharField(max_length=100,null=True, blank=True)

    class Meta:
        abstract = True

class AbstractFieldsPlus(models.Model):
    valid_till = models.DateField(null=True, blank=True)
    # Premium details
    od_premium = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True
    )
    tp_premium = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True
    )
    idv = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    sum_insured = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    net_premium = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    gst_percentage = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    gross_premium = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    remarks = models.TextField(null=True, blank=True)
    class Meta:
        abstract = True

class AbstractMotorFields(models.Model):
    registration_number = models.CharField(max_length=20,null=True, blank=True)
    make = models.CharField(max_length=100,null=True, blank=True)
    model = models.CharField(max_length=100,null=True, blank=True)
    variant = models.CharField(max_length=100,null=True, blank=True)
    fuel_type = models.CharField(max_length=10, choices=FUEL_TYPE_CHOICES,null=True, blank=True)
    year_of_manufacture = models.SmallIntegerField(null=True, blank=True)
    ncb_percentage = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    vehicle_registration_date = models.DateField(null=True, blank=True)

    class Meta:
        abstract = True

class AbstractHealthFields(models.Model):
    cover_type = models.CharField(
        max_length=30,
        choices=CoverType,
        default="INDIVIDUAL"
    )
    policy_term_years = models.PositiveSmallIntegerField(default=1)

    number_of_adults = models.PositiveSmallIntegerField(default=1)
    adult_ages = models.JSONField(null=True, blank=True)
    number_of_children = models.PositiveSmallIntegerField(default=0)
    child_ages = models.JSONField(null=True, blank=True)

    surplus_benefit = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)

    class Meta:
        abstract = True  

class AbstractHealthMember(models.Model):
    class DiseaseChoices(models.TextChoices):
        ASTHMA = "asthma", "Asthma"
        DIABETES = "diabetes", "Diabetes"
        OBESITY = "obesity", "Obesity"
        OTHER = "other", "Other"
        HYPERTENSION = "hypertension", "Hypertension"
        CHOLESTEROL = "cholesterol", "Cholesterol"

    salutation = models.CharField(max_length=20, choices=Salutation.choices, null=True, blank=True)
    first_name = models.CharField(max_length=150, null=True, blank=True)
    middle_name = models.CharField(max_length=150, null=True, blank=True)
    last_name = models.CharField(max_length=150, null=True, blank=True)
    dob = models.DateField(null=True, blank=True)
    pincode = models.CharField(max_length=150, null=True, blank=True)
    existing_disease = ArrayField(
        models.CharField(max_length=20, choices=DiseaseChoices.choices),
        blank=True,
        null=True,
        default=list
    )
    other_existing_disease = models.CharField(max_length=150, null=True, blank=True)
    age = models.PositiveIntegerField(null=True, blank=True)
    gender = models.CharField(max_length=20, choices=Gender.choices, null=True, blank=True)
    height = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    weight = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    relationship = models.CharField(max_length=20, choices=Relationship.choices)
    pan_no = models.CharField(max_length=10, null=True, blank=True)
    mobile_no = models.CharField(max_length=15, null=True, blank=True)

    @property
    def name(self):
        return f"{self.first_name or ''} {self.middle_name or ''} {self.last_name or ''}".strip()

    class Meta:
        abstract = True

class AbstractLifeFields(models.Model):
    risk_start_date = models.DateField(null=True, blank=True)
    risk_end_date = models.DateField(null=True, blank=True)
    bonus = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    fund_info = models.TextField(null=True, blank=True)
    gst_first_year = models.DecimalField(
        max_digits=5, decimal_places=2, null=True, blank=True
    )
    gst_second_year = models.DecimalField(
        max_digits=5, decimal_places=2, null=True, blank=True
    )
    gst_third_year = models.DecimalField(
        max_digits=5, decimal_places=2, null=True, blank=True
    )
    class Meta:
        abstract = True

class AbstractLifeNominee(models.Model):
    name = models.CharField(max_length=200)
    relationship = models.CharField(max_length=30, choices=Relationship.choices)

    def __str__(self):
        return f"{self.name} - {self.relationship}"

    class Meta:
        abstract = True

class BaseProperty(models.Model):
    risk_location = models.TextField(null=True, blank=True)
    occupancy = ArrayField(models.CharField(max_length=200), default=list, blank=True)
    raw_materials = ArrayField(models.CharField(max_length=200), default=list, blank=True)
    finish_goods = ArrayField(models.CharField(max_length=200), default=list, blank=True)
    first_year_claim = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    second_year_claim = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    third_year_claim = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    first_year_claim_details = models.CharField(max_length=255, null=True, blank=True)
    second_year_claim_details = models.CharField(max_length=255, null=True, blank=True)
    third_year_claim_details = models.CharField(max_length=255, null=True, blank=True)
    hypothecation = models.TextField(null=True, blank=True)

    class Meta:
        abstract = True  

class BurglaryBoolean(models.Model):
    plant_and_machinery_burglary = models.BooleanField(default=False)
    plant_and_machinery_theft = models.BooleanField(default=False)
    electronic_equipment_burglary = models.BooleanField(default=False)
    electronic_equipment_theft = models.BooleanField(default=False)
    furniture_fixture_burglary = models.BooleanField(default=False)
    furniture_fixture_theft = models.BooleanField(default=False)
    stock_burglary = models.BooleanField(default=False)
    stock_theft = models.BooleanField(default=False)
    others_burglary = models.BooleanField(default=False)
    others_theft = models.BooleanField(default=False)
    total_sum_insured_burglary = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    total_sum_insured_theft = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)

    class Meta:
        abstract = True

class AbstractFireFields(BaseProperty,BurglaryBoolean):
    communication_address = models.CharField(max_length=355, null=True, blank=True)
    policy_period = models.CharField(max_length=100, null=True, blank=True)
    building_with_compound_walls = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    plant_and_machinery = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    electronic_equipment = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    furniture_fixture = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    stock = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    others = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    total_sum_insured = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)

    basement_in_building = models.BooleanField(default=False)
    no_of_fire_fighting = models.CharField(max_length=100, null=True, blank=True)  
    building_construction_year = models.PositiveIntegerField(null=True, blank=True) 
    floors_occupied = models.CharField(max_length=20, null=True, blank=True) 
    fire_brigade_distance = models.CharField(max_length=50, null=True, blank=True) 
    watchman = models.BooleanField(default=False)
    cctv = models.BooleanField(default=False)
    building_ownership = models.CharField(
        max_length=10,
        choices=[("OWN", "Own"), ("RENTED", "Rented"), ("LEASED", "Leased")],
        null=True,
        blank=True,
    )
    class Meta:
        abstract = True  

class AbstractBurglaryFields(BaseProperty):
    plant_and_machinery = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    electronic_equipment = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    furniture_fixture = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    stock = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)
    others = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)

    total_sum_insured = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)

    class Meta:
        abstract = True  

class AbstractMarineFields(models.Model):
    DECLARATION_CHOICES = [
        ('monthly_insurance', 'Monthly Insurance'),
        ('certificate_issuance', 'Certificate Issuance'),
    ]
    CONVEYANCE_CHOICES = [
        ('sea', 'Sea'),
        ('air', 'Air'),
        ('road', 'Road'),
        ('rail', 'Rail'),
    ]
    declaration_type = models.CharField(max_length=50, choices=DECLARATION_CHOICES, null=True, blank=True)
    conveyance = ArrayField(models.CharField(max_length=20, choices=CONVEYANCE_CHOICES), default=list, null=True, blank=True)
    interest_insured = models.TextField(null=True, blank=True)

    sending_limit_import = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    sending_limit_export = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    sending_limit_domestic_sales = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    sending_limit_domestic_purchase = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)

    location_limit_import = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    location_limit_export = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    location_limit_domestic_sales = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    location_limit_domestic_purchase = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)

    initial_sum_insured_import = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    initial_sum_insured_export = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    initial_sum_insured_domestic_sales = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    initial_sum_insured_domestic_purchase = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)

    annual_turnover_import = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    annual_turnover_export = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    annual_turnover_domestic_sales = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)
    annual_turnover_domestic_purchase = models.DecimalField(max_digits=20, decimal_places=2, null=True, blank=True)

    class Meta:
        abstract = True

class AbstractWorkManCompensationFields(models.Model):
    risk_location = models.TextField(null=True, blank=True)
    contractors = ArrayField(models.CharField(max_length=200), default=list, blank=True)
    occupancy_at_risk = ArrayField(models.CharField(max_length=200), default=list, blank=True)
    claim_history = models.TextField(null=True, blank=True)
    medical_extension = models.CharField(max_length=100, null=True, blank=True)

    class Meta:
        abstract = True

class AbstractWorkManCompensationEmployeeDetail(models.Model):
    occupation = models.CharField(max_length=100)
    number_of_employees = models.PositiveIntegerField()
    monthly_wage = models.DecimalField(max_digits=15, decimal_places=2)

    class Meta:
        abstract = True  

class AbstracRiderFields(models.Model):
    rider = models.CharField(max_length=100)
    amount = models.DecimalField(max_digits=15, decimal_places=2, default=None, null=True, blank=True)
    additional_notes = models.TextField(null=True, blank=True)  

    def __str__(self):
        return f"{self.rider}"

    class Meta:
        abstract = True  

class AbstracTNCFields(models.Model):
    excess_deductibles = models.TextField(null=True, blank=True)
    exclusions = models.TextField(null=True, blank=True)
    warranties = models.TextField(null=True, blank=True)
    important_notes = models.TextField(null=True, blank=True)

    class Meta:
        abstract = True  

class AbstractGMCFields(models.Model):
    BUSINESS_TYPE_CHOICES = [
        ('fresh', 'Fresh'),
        ('renewal', 'Renewal'),
        ('market_rollover', 'Market Rollover'),
    ]

    FAMILY_DEFINITION_CHOICES = [
        ('employee_spouse', 'Employee + Spouse'),
        ('employee_spouse_children', 'Employee + Spouse + Children'),
        ('employee_spouse_children_parents', 'Employee + Spouse + Children + Parents'),
        ('employee_only', 'Employee Only'),
    ]

    PRE_POST_HOSPITALIZATION_CHOICES = [
        ('30_60', '30 - 60 days'),
        ('60_90', '60 - 90 days'),
    ]

    WAITING_PERIOD_CHOICES = [
        ('waived_off', 'Waived Off'),
        ('applicable', 'Applicable'),
    ]

    POLICY_TYPE_CHOICES = [
        ('selective', 'Selective'),
        ('non_selective', 'Non-Selective'),
    ]

    FUNDING_TYPE_CHOICES = [
        ('contributory', 'Contributory'),
        ('non_contributory', 'Non-Contributory'),
    ]

    # Basic Details
    risk_start_date = models.DateField(null=True, blank=True)
    risk_end_date = models.DateField(null=True, blank=True)
    business_type = models.CharField(max_length=20, choices=BUSINESS_TYPE_CHOICES, null=True, blank=True)
    family_definition = models.CharField(max_length=50, choices=FAMILY_DEFINITION_CHOICES, null=True, blank=True)

    # Family Members Count
    number_of_employees = models.PositiveIntegerField(null=True, blank=True)
    number_of_spouses = models.PositiveIntegerField(null=True, blank=True)
    number_of_children = models.PositiveIntegerField(null=True, blank=True)
    number_of_parents = models.PositiveIntegerField(null=True, blank=True)

    # Insurance Sums
    total_sum_insured = models.PositiveIntegerField(null=True, blank=True)
    total_lives = models.PositiveIntegerField(null=True, blank=True)
    pre_post_hospitalization = models.CharField(max_length=10, choices=PRE_POST_HOSPITALIZATION_CHOICES, null=True, blank=True)

    # Waiting Periods
    ped_existing_waiting_period = models.CharField(max_length=200, choices=WAITING_PERIOD_CHOICES, null=True, blank=True)
    special_waiting_period = models.CharField(max_length=200, choices=WAITING_PERIOD_CHOICES, null=True, blank=True)

    # Claim History
    previous_policy_number = models.CharField(max_length=50,  null=True, blank=True)
    previous_policy_start_date = models.DateField(null=True, blank=True)
    previous_policy_expiry_date = models.DateField(null=True, blank=True)
    final_premium_paid = models.PositiveIntegerField(null=True, blank=True)
    no_of_lives_at_inception = models.PositiveIntegerField(null=True, blank=True)
    claims_paid_amount = models.PositiveIntegerField(null=True, blank=True)
    claim_ratio = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    outstanding_claim = models.PositiveIntegerField(null=True, blank=True)

    # Covers - Booleans
    maternity_cover = models.BooleanField(default=False)
    domiciliary_hospitalization = models.BooleanField(default=False)
    day_care_cover = models.BooleanField(default=False)
    organ_donor = models.BooleanField(default=False)
    pre_post_natal_expense = models.BooleanField(default=False)
    health_checkup = models.BooleanField(default=False)
    room_rent_limit = models.BooleanField(default=False)
    disease_wise_sub_limit = models.BooleanField(default=False)
    lasik_surgery = models.BooleanField(default=False)
    ayush_treatment = models.BooleanField(default=False)
    covid = models.BooleanField(default=False)
    congenital_disease = models.BooleanField(default=False)
    modern_treatment = models.BooleanField(default=False)
    co_payment = models.BooleanField(default=False)
    cataract_limit = models.BooleanField(default=False)
    thirty_day_waiting_period = models.BooleanField(default=False)
    pre_existing_disease_cover = models.BooleanField(default=False)

    # Covers - Fields only shown if switches are ON
    nine_months_waiting_period = models.PositiveIntegerField(null=True, blank=True)
    normal_delivery = models.PositiveIntegerField(null=True, blank=True)
    surgical_delivery = models.PositiveIntegerField(null=True, blank=True)
    baby_day_one_cover = models.PositiveIntegerField(null=True, blank=True)
    co_pay_amount = models.PositiveIntegerField(null=True, blank=True)
    ambulance = models.PositiveIntegerField(null=True, blank=True)
    corporate_floater = models.PositiveIntegerField(null=True, blank=True)

    # Additional Fields
    number_of_children_per_family = models.PositiveIntegerField(null=True, blank=True)
    policy_type = models.CharField(max_length=20, choices=POLICY_TYPE_CHOICES, null=True, blank=True)
    funding_type = models.CharField(max_length=20, choices=FUNDING_TYPE_CHOICES, null=True, blank=True)

    class Meta:
        abstract = True
class AbstractGPAFields(models.Model):
    BUSINESS_TYPE_CHOICES = [
        ('fresh', 'Fresh'),
        ('renewal', 'Renewal'),
        ('rollover', 'Rollover'),
    ]

    FAMILY_DEFINITION_CHOICES = [
        ('employee_only', 'Employee Only'),
        ('students_parents', 'Students + Parents'),
        ('students_only', 'Students Only'),
    ]

    PROPOSAL_TYPE_CHOICES = [
        ('named', 'Named'),
        ('unnamed', 'Unnamed'),
    ]

    POLICY_TYPE_CHOICES = [
        ('selective', 'Selective'),
        ('non_selective', 'Non-Selective'),
    ]

    SUM_INSURED_TYPE_CHOICES = [
        ('graded', 'Graded'),
        ('flat', 'Flat'),
        ('salary_linked', 'Salary Linked'),
    ]

    TOTAL_WEEKS = [
        ('52', '52'),
        ('104', '104'),
    ]

    # Basic Info
    address = models.TextField(null=True, blank=True)

    # Policy Details
    business_type = models.CharField(max_length=20, choices=BUSINESS_TYPE_CHOICES, null=True, blank=True)
    family_definition = models.CharField(max_length=30, choices=FAMILY_DEFINITION_CHOICES, null=True, blank=True)
    total_employee = models.PositiveIntegerField(null=True, blank=True)
    total_students = models.PositiveIntegerField(null=True, blank=True)
    total_parents = models.PositiveIntegerField(null=True, blank=True)
    total_no_of_lives = models.PositiveIntegerField(null=True, blank=True)
    industry_type = models.CharField(max_length=100, null=True, blank=True)
    proposal_type = models.CharField(max_length=10, choices=PROPOSAL_TYPE_CHOICES, null=True, blank=True)
    policy_type = models.CharField(max_length=15, choices=POLICY_TYPE_CHOICES, null=True, blank=True)
    insured_description = models.TextField(null=True, blank=True)
    sum_insured_type = models.CharField(max_length=20, choices=SUM_INSURED_TYPE_CHOICES, null=True, blank=True)

    flat_sum_insured = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    salary_sum_insured = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)

    # Covers (Boolean flags)
    cover_accidental_death = models.BooleanField(default=False)
    cover_permanent_total_disable = models.BooleanField(default=False)
    cover_permanent_partial_disable = models.BooleanField(default=False)
    cover_temporary_total_disable = models.BooleanField(default=False)

    ttd_per_week_sum_insured = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    total_weeks = models.CharField(max_length=20, choices=TOTAL_WEEKS, null=True, blank=True)

    graded_name = models.CharField(max_length=255, null=True, blank=True)
    graded_sum_insured = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    ipd_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    opd_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)

    education_benefit_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    home_alteration_vehicle_modification_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    family_transportation_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    burns_fracture_dislocation_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    coma_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    ambulance_service_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    repatriation_of_remains_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    funeral_benefit_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)

    # Additional Covers
    cover_medical_extension = models.BooleanField(default=False)
    cover_terrorism = models.BooleanField(default=False)
    cover_ambulance_charges = models.BooleanField(default=False)
    cover_maternity_leave_extension = models.BooleanField(default=False)
    cover_child_education_bonus = models.BooleanField(default=False)
    cover_modification_extension = models.BooleanField(default=False)
    cover_outpatient_expenses = models.BooleanField(default=False)
    aggregate_limit = models.BooleanField(default=False)
    max_agg_limit = models.DecimalField(max_digits=15, decimal_places=2, null=True, blank=True)

    class Meta:
        abstract = True

# Personal Finance Manager — Backend API

Django + DRF backend for a personal finance manager. Tracks **accounts**, **transactions** with nested split items, **categories/subcategories**, **people**, and a **ledger** for accurate balances. Exposes a JWT-protected REST API and a dashboard aggregation endpoint.

This document is the contract for the frontend team.

---

## Stack

- Django 5.2, Django REST Framework
- JWT auth via `djangorestframework-simplejwt`
- SQLite (dev) / any Django-supported DB
- Default base URL: `http://localhost:8088`
- All API routes are prefixed with `/api/`

---

## Authentication

All endpoints require JWT auth **except**:

- `POST /api/users/` (register)
- `POST /api/users/register/` (alias)
- `POST /api/users/login/`
- `POST /api/token/`
- `POST /api/token/refresh/`

Send the access token on every protected request:

```
Authorization: Bearer <access_token>
```

### Register

```http
POST /api/users/
Content-Type: application/json

{
  "email": "alice@example.com",
  "username": "alice",
  "password": "s3cret-pass"
}
```

Response `201 Created`:

```json
{ "id": 1, "email": "alice@example.com", "username": "alice" }
```

### Login

```http
POST /api/users/login/
Content-Type: application/json

{ "email": "alice@example.com", "password": "s3cret-pass" }
```

Response `200 OK`:

```json
{
  "refresh": "<refresh_token>",
  "access":  "<access_token>"
}
```

> Token lifetime: access **1 day**, refresh **1 day**.

### Refresh access token

```http
POST /api/token/refresh/
Content-Type: application/json

{ "refresh": "<refresh_token>" }
```

Response:

```json
{ "access": "<new_access_token>" }
```

### Alternative: token-pair endpoint

```http
POST /api/token/
{ "username": "<email>", "password": "..." }
```

Returns the same `{ access, refresh }` shape as `/users/login/`.

---

## Conventions

### Pagination

All list endpoints use page-number pagination:

- Default page size: **50**
- Max page size: **500**
- Query params: `?page=1&page_size=50`

Response shape:

```json
{
  "count": 327,
  "next": "http://.../?page=2",
  "previous": null,
  "results": [ ... ]
}
```

### Filtering / search / ordering

Each list endpoint supports a `?search=` (substring on configured fields) and `?ordering=` query param. Specific filters per resource are listed below.

### Errors

DRF standard. Validation errors come back as `400` with field-keyed errors:

```json
{ "amount": ["Amount must be greater than 0."] }
```

Or non-field errors:

```json
{ "non_field_errors": ["..."] }
```

### Money

All money fields are decimals with **2 decimal places, max 12 digits**. Send as a JSON number or a string (`"300.00"`); the server stores it precisely.

### User scoping

Every resource is **scoped to the authenticated user**. You can only see/modify your own accounts, people, categories, transactions, etc. Foreign keys to a different user's resource will return `400`.

---

## Resources

### Accounts

```
GET    /api/accounts/         # list (own)
POST   /api/accounts/         # create
GET    /api/accounts/{id}/    # retrieve
PUT    /api/accounts/{id}/    # full update
PATCH  /api/accounts/{id}/    # partial update
DELETE /api/accounts/{id}/
```

**Fields**

| Field           | Type    | Notes                                              |
|-----------------|---------|----------------------------------------------------|
| `id`            | int     | read-only                                          |
| `user`          | int     | read-only (auto-set to logged-in user)             |
| `name`          | string  | required                                           |
| `account_type`  | enum    | `bank` \| `wallet` \| `credit_card`                |
| `credit_limit`  | decimal | only for `credit_card`; `null` otherwise           |
| `statement_day` | int     | 1–31, optional. Used for credit card statements    |
| `due_days`      | int     | default `20`. Days from statement to payment due   |

**Filters**: `?search=<name substring>`, `?ordering=name|-name|id`

**Example create**

```json
POST /api/accounts/
{
  "name": "HDFC Credit Card",
  "account_type": "credit_card",
  "credit_limit": "150000.00",
  "statement_day": 5,
  "due_days": 18
}
```

---

### People

A "person" is anyone you split bills or share money with (friend, roommate, vendor, etc.).

```
GET    /api/people/
POST   /api/people/
GET    /api/people/{id}/
PUT    /api/people/{id}/
PATCH  /api/people/{id}/
DELETE /api/people/{id}/
```

**Fields**

| Field  | Type   | Notes                                                  |
|--------|--------|--------------------------------------------------------|
| `id`   | int    | read-only                                              |
| `user` | int    | read-only                                              |
| `name` | string | required; trimmed and Title-Cased on save (e.g., `"alice"` → `"Alice"`) |

**Filters**: `?search=<name>`, `?ordering=name|-name|id`

---

### Categories

```
GET    /api/categories/
POST   /api/categories/
GET    /api/categories/{id}/
PUT    /api/categories/{id}/
PATCH  /api/categories/{id}/
DELETE /api/categories/{id}/
```

**Fields**

| Field        | Type     | Notes                              |
|--------------|----------|------------------------------------|
| `id`         | int      | read-only                          |
| `user`       | int      | read-only                          |
| `name`       | string   | required, Title-Cased; unique per user |
| `created_at` | datetime | read-only                          |

**Filters**: `?search=<name>`, `?ordering=name|created_at`

---

### Subcategories

```
GET    /api/subcategories/
POST   /api/subcategories/
GET    /api/subcategories/{id}/
PUT    /api/subcategories/{id}/
PATCH  /api/subcategories/{id}/
DELETE /api/subcategories/{id}/
```

**Fields**

| Field           | Type     | Notes                                          |
|-----------------|----------|------------------------------------------------|
| `id`            | int      | read-only                                      |
| `user`          | int      | read-only                                      |
| `category`      | int      | required; must belong to the logged-in user    |
| `category_name` | string   | read-only convenience for UI                   |
| `name`          | string   | required, Title-Cased; unique within category  |
| `created_at`    | datetime | read-only                                      |

**Filters**: `?search=<name>`, `?category=<id>` (filter by parent category), `?ordering=name|created_at`

---

### Transactions (with nested items)

A transaction represents one financial event on one account. It can be broken down into multiple **items** (e.g., an Uber ride split between you and friends). Items are optional, but **if you supply items, their amounts must sum to the transaction `amount`**.

```
GET    /api/transactions/
POST   /api/transactions/
GET    /api/transactions/{id}/
PUT    /api/transactions/{id}/
PATCH  /api/transactions/{id}/
DELETE /api/transactions/{id}/
```

**Transaction fields**

| Field         | Type     | Notes                                                       |
|---------------|----------|-------------------------------------------------------------|
| `id`          | int      | read-only                                                   |
| `user`        | int      | read-only                                                   |
| `account`     | int      | required; must belong to user                               |
| `txn_type`    | enum     | `income` \| `expense` \| `transfer`                         |
| `txn_date`    | date     | `YYYY-MM-DD`                                                |
| `description` | string   | optional, free text                                         |
| `amount`      | decimal  | required, `> 0`                                             |
| `ref_no`      | string   | optional bank/external reference                            |
| `hash`        | string   | read-only, auto-generated from date/amount/description/ref  |
| `created_at`  | datetime | read-only                                                   |
| `items`       | array    | optional; see below                                         |

**TransactionItem fields**

| Field             | Type    | Notes                                                                 |
|-------------------|---------|-----------------------------------------------------------------------|
| `id`              | int     | read-only                                                             |
| `name`            | string  | optional label for the line                                           |
| `amount`          | decimal | required, `> 0`                                                       |
| `category`        | int     | optional; must belong to user                                         |
| `subcategory`     | int     | optional; must belong to selected `category` and to user              |
| `person`          | int     | optional; must belong to user                                         |
| `affects_balance` | bool    | default `false`. `true` means this creates debt/credit with `person`  |
| `balance_type`    | enum    | `gave` (they owe you) \| `got` (you owe them). Required if `affects_balance` |
| `is_settlement`   | bool    | default `false`. Marks a settlement of a previous balance. Requires `affects_balance=true` |

**Filters**

| Param           | Effect                                                          |
|-----------------|-----------------------------------------------------------------|
| `search`        | substring match on `description` or `ref_no`                    |
| `ordering`      | `txn_date`, `amount`, `created_at`, `id` (prefix `-` for desc)  |
| `account`       | filter by account id                                            |
| `txn_type`      | one of `income` / `expense` / `transfer`                        |
| `category`      | items linked to this category id                                |
| `subcategory`   | items linked to this subcategory id                             |
| `person`        | items linked to this person id                                  |
| `year`          | integer, e.g. `2026`                                            |
| `month`         | integer, 1–12                                                   |
| `start_date`    | `YYYY-MM-DD` (inclusive)                                        |
| `end_date`      | `YYYY-MM-DD` (inclusive)                                        |
| `amount_min`    | decimal                                                         |
| `amount_max`    | decimal                                                         |

**Validation rules** (applied on POST/PUT/PATCH)

1. `amount > 0`
2. Each item `amount > 0`
3. If `items` are provided, **`sum(item.amount) === transaction.amount`**, otherwise `400`
4. If `item.affects_balance == true` then `item.person` and `item.balance_type` are required
5. `item.is_settlement == true` requires `item.affects_balance == true`
6. If both `item.category` and `item.subcategory` are sent, the subcategory must belong to that category
7. `account`, `category`, `subcategory`, `person` must all belong to the logged-in user

**Update behaviour**

- `PUT`/`PATCH` with `items` performs a **full replace** of the items list inside a DB transaction.
- `PUT`/`PATCH` without `items` leaves the existing items untouched.
- `hash` is regenerated automatically on save.

#### Example: split-expense transaction

```http
POST /api/transactions/
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "account": 1,
  "txn_type": "expense",
  "txn_date": "2026-04-27",
  "description": "Uber with friends",
  "amount": "300.00",
  "ref_no": "UBR-9921",
  "items": [
    {
      "name": "Their share",
      "amount": "200.00",
      "category": 2,
      "subcategory": 3,
      "person": 4,
      "affects_balance": true,
      "balance_type": "gave"
    },
    {
      "name": "My share",
      "amount": "100.00",
      "category": 2,
      "subcategory": 3
    }
  ]
}
```

Response `201`:

```json
{
  "id": 87,
  "user": 1,
  "account": 1,
  "txn_type": "expense",
  "txn_date": "2026-04-27",
  "description": "Uber with friends",
  "amount": "300.00",
  "ref_no": "UBR-9921",
  "hash": "a3c1f9...md5...",
  "created_at": "2026-04-27T11:13:42Z",
  "items": [
    { "id": 200, "name": "Their share", "amount": "200.00", "category": 2,
      "subcategory": 3, "person": 4, "affects_balance": true,
      "balance_type": "gave", "is_settlement": false },
    { "id": 201, "name": "My share", "amount": "100.00", "category": 2,
      "subcategory": 3, "person": null, "affects_balance": false,
      "balance_type": null, "is_settlement": false }
  ]
}
```

#### Example: settlement (someone repays you)

```json
{
  "account": 1,
  "txn_type": "income",
  "txn_date": "2026-04-30",
  "description": "Repayment from Alice",
  "amount": "200.00",
  "items": [
    {
      "amount": "200.00",
      "person": 4,
      "affects_balance": true,
      "balance_type": "got",
      "is_settlement": true
    }
  ]
}
```

---

### Dashboard

Aggregated read-only summary for the home screen.

```
GET /api/dashboard/
```

**Response shape**

```json
{
  "accounts": [
    { "id": 1, "name": "HDFC Savings", "type": "bank", "balance": 60000.0 },
    { "id": 3, "name": "HDFC Credit Card", "type": "credit_card", "balance": 2500.0 }
  ],
  "net_worth": {
    "assets": 60900.0,
    "liabilities": 2500.0,
    "net_worth": 58400.0
  },
  "monthly": {
    "income":  60200.0,
    "expense": 3300.0,
    "savings": 56900.0
  },
  "top_categories": [
    { "category__name": "Income",   "total": 60000.0 },
    { "category__name": "Shopping", "total":  4000.0 },
    { "category__name": "Food",     "total":   500.0 },
    { "category__name": "Transport","total":   500.0 }
  ],
  "top_subcategories": [
    { "subcategory__name": "Clothes", "category__name": "Shopping",  "total": 4000.0 },
    { "subcategory__name": "Snacks",  "category__name": "Food",      "total":  500.0 },
    { "subcategory__name": "Uber",    "category__name": "Transport", "total":  300.0 }
  ],
  "person_balances": [
    { "person": "Alice", "owed_to_me": 500.0, "i_owe":   0.0, "net":  500.0 },
    { "person": "Bob",   "owed_to_me": 100.0, "i_owe": 250.0, "net": -150.0 }
  ]
}
```

Notes:

- `accounts[].balance` for a credit card is **outstanding debt** (positive number means you owe). For bank/wallet, it's available balance.
- `monthly` is for the **current calendar month**.
- `top_categories` is the top 5 by total item amount.
- `top_subcategories` is the top 5 by total item amount, restricted to items where a subcategory is set. Each entry includes the parent `category__name` for context.
- `person_balances.net` = `owed_to_me − i_owe` (positive: net receivable; negative: net payable).

---

## Ledger model (read-only, internal)

Every transaction creates one or more **`LedgerEntry`** rows used to compute account balances. There is no public CRUD API for ledger entries — they're managed automatically. Balances surfaced via `/api/dashboard/` already account for ledger logic:

- **Bank / wallet**: expense decreases balance, income increases balance.
- **Credit card**: expense increases outstanding debt, payment decreases it.

---

## Validation cheatsheet (frontend forms)

| Form                  | Rules                                                                                |
|-----------------------|--------------------------------------------------------------------------------------|
| Account               | `name` required. `credit_limit` only for `credit_card`. `statement_day` ∈ [1, 31].   |
| Person                | `name` required (auto Title-Cased).                                                  |
| Category              | `name` required, unique per user.                                                    |
| Subcategory           | `category` required (own); `name` unique within category.                            |
| Transaction           | `account`, `txn_type`, `txn_date`, `amount > 0`. If `items` sent → sum must match.   |
| Transaction → item    | `amount > 0`. `affects_balance` ⇒ `person` + `balance_type`. `is_settlement` ⇒ `affects_balance`. |

---

## Setup (backend dev only)

```bash
git clone <repo-url>
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # Linux/Mac
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver localhost:8088
```

Admin: <http://localhost:8088/admin/>
API root: <http://localhost:8088/api/>

---

## Mock dataset for frontend testing

A self-contained JSON fixture you can hard-code in the frontend (or seed via the API) to preview every screen — accounts, categories, transactions with split items, and settlement flow — without standing up a real backend.

### What it covers

- **Salary** as a single-item `income` transaction.
- **Uber with friends** — split `expense` where one item creates a *gave* balance against a person.
- **Grocery shopping** — single-account `expense` with multiple line items under one subcategory.
- **Repay friend** — `is_settlement` item that closes a prior person balance.

### Renderable surfaces

You can drive these views from the dataset alone:

- Account balances list
- Net worth (assets / liabilities / total)
- Monthly summary (income / expense / savings)
- Top categories
- Person balances (who owes whom)

### The fixture

```json
{
  "accounts": [
    { "id": 1, "name": "HDFC Savings",     "type": "bank",        "balance": 900.0 },
    { "id": 2, "name": "SBI Salary",       "type": "bank",        "balance": 60000.0 },
    { "id": 3, "name": "HDFC Credit Card", "type": "credit_card", "balance": 2500.0 }
  ],
  "people": [
    { "id": 1, "name": "Amit" },
    { "id": 2, "name": "Riya" }
  ],
  "categories": [
    { "id": 1, "name": "Income" },
    { "id": 2, "name": "Transport" },
    { "id": 3, "name": "Food" },
    { "id": 4, "name": "Shopping" }
  ],
  "subcategories": [
    { "id": 1, "category": 2, "name": "Uber" },
    { "id": 2, "category": 2, "name": "Bus" },
    { "id": 3, "category": 3, "name": "Snacks" },
    { "id": 4, "category": 4, "name": "Clothes" }
  ],
  "transactions": [
    {
      "id": 1,
      "account": 2,
      "txn_type": "income",
      "txn_date": "2026-04-01",
      "description": "Salary April",
      "amount": 60000.0,
      "items": [
        { "name": "Salary", "amount": 60000.0, "category": 1 }
      ]
    },
    {
      "id": 2,
      "account": 1,
      "txn_type": "expense",
      "txn_date": "2026-04-05",
      "description": "Uber with friends",
      "amount": 300.0,
      "items": [
        { "name": "Uber ride", "amount": 200.0, "category": 2, "subcategory": 1, "person": 1, "affects_balance": true, "balance_type": "gave" },
        { "name": "My share", "amount": 100.0, "category": 2, "subcategory": 1 }
      ]
    },
    {
      "id": 3,
      "account": 3,
      "txn_type": "expense",
      "txn_date": "2026-04-10",
      "description": "Grocery shopping",
      "amount": 100.0,
      "items": [
        { "name": "Maggie",     "amount": 50.0, "category": 3, "subcategory": 3 },
        { "name": "Chocolate",  "amount": 35.0, "category": 3, "subcategory": 3 },
        { "name": "Cold drink", "amount": 15.0, "category": 3, "subcategory": 3 }
      ]
    },
    {
      "id": 4,
      "account": 1,
      "txn_type": "expense",
      "txn_date": "2026-04-15",
      "description": "Repay Amit",
      "amount": 200.0,
      "items": [
        { "name": "Uber repayment", "amount": 200.0, "category": 2, "person": 1, "affects_balance": true, "balance_type": "got", "is_settlement": true }
      ]
    }
  ]
}
```

### Notes

- All `items[].amount` sums equal the parent `transaction.amount` — required by the API.
- Transaction #4 was changed from `transfer` to `expense`: `transfer` in this app means moving money **between your own accounts**. Paying back a friend is an outgoing `expense` whose item carries the settlement flag.
- `account.balance` for `credit_card` represents **outstanding debt** (positive number = you owe).
- Money values appear here as JSON numbers for readability. The real API accepts both numbers and strings (`"200.00"`); responses are strings preserving 2-decimal precision.
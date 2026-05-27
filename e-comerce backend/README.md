# E-commerce API Backend

Django REST API for the Sunny e-commerce platform. It powers the storefront (Next.js), admin tooling, and integrations for catalog, cart, checkout, users, and site configuration.

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Django 5.2 |
| API | Django REST Framework 3.x |
| Auth | JWT (`djangorestframework-simplejwt`) + Google Sign-In |
| API docs | drf-spectacular (OpenAPI / Swagger) |
| Database | SQLite (default) or PostgreSQL via `DATABASE_URL` |
| Media | Local filesystem (`MEDIA_ROOT`) |
| Background jobs | Huey (SQLite-backed) |
| Tree categories | django-mptt |

**Python:** 3.13+  
**Dependency management:** [Poetry](https://python-poetry.org/)

## Features

- **Catalog** — Nested categories (MPTT), brands, products, variants (SKU, price, stock), product images
- **Attributes** — Product attributes, values, category mappings, variant-level attribute links
- **Cart** — User- or session-based carts and line items
- **Orders** — Orders and order items with status tracking
- **Users** — Custom user model, groups/permissions, JWT login, Google `id_token` login for storefront
- **Site settings** — Store name, logo, favicon, contact details, social links (single active config)
- **Core** — Shared viewsets, pagination, file upload/delete helpers
- **Admin** — Django admin at `/admin/`
- **API documentation** — Interactive Swagger UI at `/api/docs/`

## Project structure

```
backend/
├── config/           # Django settings, root URLs, WSGI
├── core/             # Base models, pagination, file APIs
├── users/            # User model, JWT, Google auth, groups
├── catalog/          # Categories, brands, products, variants
├── attributes/       # Attribute definitions and variant links
├── cart/             # Shopping carts
├── orders/           # Orders
├── settings_app/     # Site-wide storefront settings
├── manage.py
├── pyproject.toml
└── media/            # Uploaded images (categories, products, site)
```

## Prerequisites

- Python **3.13**
- Poetry
- (Optional) PostgreSQL for production

## Quick start

### 1. Install dependencies

```bash
cd backend
poetry install
```

### 2. Environment variables

Copy the example file and edit values:

```bash
cp .env.example .env
```

| Variable | Description | Default |
| --- | --- | --- |
| `SECRET_KEY` | Django secret key | — |
| `DEBUG` | Debug mode | `True` |
| `DATABASE_URL` | DB connection string | `sqlite:///db.sqlite3` |
| `ALLOWED_HOSTS` | Comma-separated hosts | (empty) |
| `CSRF_TRUSTED_ORIGINS` | Trusted origins for CSRF | (empty) |
| `BACKEND_URL` | Public base URL of this server | `http://localhost:8000` |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID (storefront sign-in) | — |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret | — |
| `ACCESS_TOKEN_LIFETIME` | JWT access token lifetime (minutes) | `60` |
| `REFRESH_TOKEN_LIFETIME` | JWT refresh token lifetime (days) | `7` |
| `OAUTHLIB_INSECURE_TRANSPORT` | Allow OAuth over HTTP in dev | `1` |
| `EMAIL_*` | SMTP settings for outbound email | see `.env.example` |
| `OPENAI_API_KEY` | Reserved for future integrations | — |

**PostgreSQL example:**

```env
DATABASE_URL=postgres://user:password@localhost:5432/ecommerce
```

### 3. Database and superuser

```bash
poetry run python manage.py migrate
poetry run python manage.py createsuperuser
```

### 4. Run the development server

```bash
poetry run python manage.py runserver
```

API base URL: **http://localhost:8000/api/**

## API overview

All JSON APIs are mounted under `/api/`. Unless noted, endpoints require a JWT:

```http
Authorization: Bearer <access_token>
```

### Documentation

| URL | Description |
| --- | --- |
| `/api/docs/` | Swagger UI |
| `/api/schema/` | OpenAPI schema (JSON) |

### Authentication

| Method | Endpoint | Auth |
| --- | --- | --- |
| `POST` | `/api/auth/token/` | Public — username/password → access + refresh |
| `POST` | `/api/auth/token/refresh/` | Public — refresh → new access |
| `POST` | `/api/auth/google/` | Public — Google `id_token` → JWT + user (used by Next.js storefront) |

**Google sign-in body:**

```json
{
  "id_token": "<google-id-token-from-gsi>"
}
```

**Response (success):**

```json
{
  "message": "Login successful",
  "is_new_user": false,
  "access": "<jwt-access>",
  "refresh": "<jwt-refresh>",
  "user": { "id": 1, "email": "...", "first_name": "...", "last_name": "..." }
}
```

### Catalog

| Resource | Base path |
| --- | --- |
| Categories | `/api/categories/` |
| Brands | `/api/brands/` |
| Products | `/api/products/` |
| Storefront products | `/api/products_all/` |
| Storefront product detail | `/api/products_all/detail/?slug={slug}&variant={id}` |
| Storefront grouped products | `/api/products_all/grouped/` |
| Product variants | `/api/product-variants/` |
| Product images | `/api/product-images/` |

Categories support a parent/child tree (MPTT). List endpoints support filtering, search, ordering, and pagination.

### Attributes

| Resource | Base path |
| --- | --- |
| Attributes | `/api/attributes/` |
| Attribute values | `/api/attribute-values/` |
| Category attributes | `/api/category-attributes/` |
| Variant attributes | `/api/variant-attributes/` |

### Cart

| Resource | Base path |
| --- | --- |
| Carts | `/api/carts/` |
| Cart items | `/api/cart-items/` |
| Storefront cart (guest or user) | `GET /api/storefront/cart/` (header `X-Cart-Session`) |
| Storefront add to cart | `POST /api/storefront/cart/items/` |
| Storefront checkout | `POST /api/storefront/checkout/` (auth required) |

### Orders

| Resource | Base path |
| --- | --- |
| Orders | `/api/orders/` |
| Order items | `/api/order-items/` |

### Site settings

| Resource | Base path |
| --- | --- |
| Site settings | `/api/site-settings/` |

Used by the storefront header (logo, phone, site name). Only one `SiteSetting` row is intended per deployment.

### Users & permissions

| Resource | Base path |
| --- | --- |
| Users | `/api/users/` |
| Groups | `/api/groups/` |
| Permissions list | `/api/permissions/` |
| Current user | `/api/users/me/` |

### Core utilities

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/file-upload/` | Upload files |
| `POST` | `/api/file-delete/` | Delete files |

## Storefront integration

The Next.js template (`nextjs-ecommerce-template`) expects:

```env
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000/api
NEXT_PUBLIC_GOOGLE_CLIENT_ID=<same-as-GOOGLE_CLIENT_ID>
```

Relevant storefront calls:

- `POST /api/auth/google/` — Google sign-in
- `GET /api/categories/` — Header category dropdown
- `GET /api/site-settings/` — Logo, phone, site name

## CORS

`CORS_ALLOW_ALL_ORIGINS` is enabled in settings for local development. Restrict origins before production.

## Media & static files

- **Uploads:** `media/` (served at `/media/` when `DEBUG=True`)
- **Static collect:** `poetry run python manage.py collectstatic`

## Django admin

- URL: http://localhost:8000/admin/
- Create a superuser with `createsuperuser` to manage data in the admin UI.

## Background tasks

Huey is configured with a SQLite queue (`huey.sqlite3`). Use it for async jobs as they are added to the project.

## Production notes

- Set `DEBUG=False`, a strong `SECRET_KEY`, and explicit `ALLOWED_HOSTS` / `CSRF_TRUSTED_ORIGINS`
- Use PostgreSQL via `DATABASE_URL`
- Serve with **Gunicorn** (included in dependencies) behind a reverse proxy
- Configure real SMTP for transactional email
- Align `GOOGLE_CLIENT_ID` / authorized JavaScript origins with your storefront domain
- Do not commit `.env` or secrets to version control

## Common commands

```bash
# Migrations
poetry run python manage.py makemigrations
poetry run python manage.py migrate

# Shell
poetry run python manage.py shell

# Tests (when added)
poetry run python manage.py test
```

## License

Private / internal — see repository root for license terms.

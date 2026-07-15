# Sunny E-Commerce Storefront

A modern, high-performance, and visually stunning Progressive Web Application (PWA) e-commerce storefront. This frontend is built with **Next.js (App Router)**, **Material UI (MUI)**, and **Tailwind CSS**, fully integrated with the Django REST API backend.

---

## 🚀 Features

- **🛍️ Complete Shopping Flow:**
  - Dynamic **Home Page** with hero banners, category grids, and product carousels (new arrivals, featured).
  - **Product Listing Page (PLP)** with multi-facet sidebar filtering (by category, brand, price, and custom attributes).
  - **Product Detail Page (PDP)** with image gallery, variant selection (size, color, etc.), stock check, and description.
  - Interactive **Cart Drawer & Cart Page** with persistent guest sessions and logged-in user syncing.
  - Multi-step **Checkout Page** with shipping address form, order summary, and placement.
  - **Order Confirmation & Order History** views.

- **🎨 Premium User Experience:**
  - **Tailwind CSS + MUI Integration:** Combining MUI's rich component library (inputs, dialogs, skeletal loading) with Tailwind's utility-first styling for maximum flexibility and modern look.
  - Custom brand design with sleek dark mode support, smooth gradients, hover micro-animations, and glassmorphic overlays.
  - **Responsive Layout:** Tailored layouts optimized for mobile, tablet, and desktop screens.

- **📲 Progressive Web App (PWA):**
  - Fully installable on iOS, Android, and desktop.
  - Offline caching of assets (JS, CSS, fonts, static assets) using Workbox.
  - Customized Web Manifest containing theme colors, icons, shortcuts, and standalone display configurations.
  - In-app **Install Pill** and **New Version Update Toast**.

- **🔐 Robust Auth & Session Management:**
  - Custom JWT-based authentication (Login, Register).
  - Google Sign-In integration matching the backend JWT token swap (`POST /api/auth/google/`).
  - Guest cart sessions tracked using a unique `X-Cart-Session` header.

---

## 🛠️ Technology Stack

- **Framework:** Next.js (App Router, React 19)
- **Styling:** Tailwind CSS + Material UI (MUI v6)
- **PWA support:** `@ducanh2912/next-pwa`
- **HTTP Client:** Axios (configured with interceptors for token refresh)
- **Icons:** Lucide React / MUI Icons
- **State Management:** Zustand (for Cart and Auth states) or standard React Context

---

## 📂 Project Structure

Once initialized, the directory structure will follow:

```text
nextjs/
├── public/                 # Web Manifest, icons, static images
│   ├── manifest.json       # PWA Manifest
│   └── icons/              # Brand & PWA icons
├── src/
│   ├── app/                # Next.js App Router (Layouts & Pages)
│   │   ├── (auth)/         # Login, Register, Google Auth callback
│   │   ├── cart/           # Cart page
│   │   ├── checkout/       # Checkout page
│   │   ├── orders/         # Order history & confirmation
│   │   ├── products/       # Products listing & detail pages
│   │   ├── layout.jsx      # Root Layout (Theme & Provider injection)
│   │   └── page.jsx        # Storefront Homepage
│   ├── components/         # Reusable UI components
│   │   ├── common/         # Button, Input, Modal, Loader
│   │   ├── layout/         # Header, Footer, Sidebar, CartDrawer
│   │   ├── product/        # ProductCard, ProductGrid, ProductFilters
│   │   └── pwa/            # InstallPrompt, UpdateToast
│   ├── context/            # Theme, Auth, Cart contexts
│   ├── hooks/              # Custom React hooks (useCart, useAuth, useProducts)
│   ├── services/           # API wrapper / Axios client configuration
│   └── styles/             # Global CSS and Tailwind directives
├── tailwind.config.js      # Tailwind configuration
├── theme.js                # MUI custom theme config (synchronized with Tailwind)
├── next.config.js          # Next.js & PWA plugin configurations
└── package.json
```

---

## 🔌 API Integrations

The storefront connects to the Django backend at `http://localhost:8000/api/` using these key routes:

| Feature | HTTP Method | Endpoint | Description |
| --- | --- | --- | --- |
| **Auth** | `POST` | `/api/auth/token/` | Credentials login (JWT) |
| **Auth** | `POST` | `/api/auth/google/` | Swap Google ID token for JWT |
| **Catalog** | `GET` | `/api/categories/` | Nested category tree (Header/Sidebar) |
| **Catalog** | `GET` | `/api/products_all/` | Paginated and filterable products |
| **Catalog** | `GET` | `/api/products_all/detail/?slug={s}&variant={v}` | Product details for variant |
| **Cart** | `GET` | `/api/storefront/cart/` | Fetch current session/user cart |
| **Cart** | `POST` | `/api/storefront/cart/items/` | Add/update item quantity in cart |
| **Checkout**| `POST` | `/api/storefront/checkout/` | Place order from cart |
| **Orders** | `GET` | `/api/orders/` | List current user's past orders |
| **Settings**| `GET` | `/api/site-settings/` | Site title, logo, contact, links |

---

## ⚙️ Configuration & Environment

Create a `.env.local` file in the root of the `nextjs/` folder:

```env
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000/api
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

---

## 🚀 Setup & Execution

### 1. Initialize & Install Dependencies
```bash
# In the workspace directory
cd nextjs
npm install
```

### 2. Start Development Server
```bash
npm run dev
```
The storefront will run on `http://localhost:3000`.

### 3. Build & Test PWA Features Locally
To check PWA installation and service worker behaviors:
```bash
npm run build
npm run start
```
Use HTTPS or `localhost` to allow Chrome/Firefox to prompt for PWA installation.

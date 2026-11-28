# 📚 Class Resource Hub

A modern, full-stack platform where a college class can access **all of its academic resources in one place** — notes, previous year questions, syllabi, assignments, practical files, reference books and more.

> Built with a premium, mobile-first design, smooth animations, secure authentication, and a clean, extensible architecture.

---

## ✨ Features

### For students
- **Personalized dashboard** — greeting, live totals, recently added resources
- **Category explorer** — icon-driven cards with live resource counts, fetched from the API
- **Powerful search** — across titles, descriptions and categories
- **Category collections** — shareable, refresh-safe URLs (`/categories/:slug`) with search & sorting
- **Resource detail modal** — quick view with safe external links (`rel="noopener noreferrer"`)
- **Light & dark mode** — respects `prefers-color-scheme`, toggle persisted locally

### For administrators
- **Protected admin dashboard** — sidebar layout (responsive slide-over on mobile)
- **Resource management** — add, edit, delete, search, filter by category
- **Category management** — create, edit (stable slugs), delete with safety guard (categories containing resources cannot be deleted by accident)
- **Inline category creation** — create a new category without leaving the resource form; it becomes immediately selectable
- **Live stats** — totals, recently added, per-category distribution

### Platform
- **Secure auth** — register/login/logout, rotating refresh tokens (httpOnly cookies), bcrypt password hashing, server-side role enforcement (admin privileges are *never* trusted from the client)
- **Contact developer** — floating action button on every page (works without login), Formspree-powered form with validation, loading, success and error states
- **Animations** — GSAP hero entrance & scroll reveals, Motion (Framer Motion successor) for modals, cards and micro-interactions — all respecting `prefers-reduced-motion`
- **Responsive** — mobile-first from small phones to desktop monitors, no horizontal overflow
- **Production-ready API** — Zod validation, centralized error handling, rate limiting, Helmet, CORS, consistent response envelopes, pagination

---

## 🛠 Tech Stack

| Layer     | Technologies |
|-----------|--------------|
| Frontend  | React 18, Vite, TypeScript, Tailwind CSS, shadcn-style UI (Radix), Motion, GSAP, Lucide, TanStack Query, React Router 7, Sonner |
| Backend   | Node.js, Express, TypeScript, Mongoose 8, Zod |
| Auth      | Custom JWT access tokens + rotating refresh tokens (httpOnly cookies), bcryptjs |
| Email     | Formspree (contact form) |
| Database  | MongoDB (any deployment) + embedded dev fallback (see below) |

---

## 🚀 Getting Started

### Prerequisites
- Node.js ≥ 20
- MongoDB (optional in development — see below)

### 1. Install

```bash
npm install
```

### 2. Configure environment

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Then edit `server/.env` — at minimum set strong secrets and the admin account:

| Variable | Purpose |
|----------|---------|
| `MONGODB_URI` | MongoDB connection string (production: required) |
| `JWT_SECRET` / `JWT_REFRESH_SECRET` | Token signing secrets (`openssl rand -hex 32`) |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Administrator account created on first boot |
| `CLIENT_ORIGIN` | Allowed CORS origins |
| `VITE_FORMSPREE_ENDPOINT` (client) | Formspree form URL for the contact form |

### 3. Seed starter content (optional)

```bash
npm run seed
```

Creates starter categories and resources — ordinary database data that admins can edit or delete.

### 4. Run in development

```bash
npm run dev
```

- Client: http://localhost:5173 (proxies `/api` to the server)
- API: http://localhost:5000

### 5. Production

```bash
npm run build
npm start
```

The Express server serves the built client and the API from a single origin.

### 6. Docker

Build the image from the repository root. The image builds the client, copies its
build output into `server/public`, and serves the frontend and API from Express:

```bash
docker build --build-arg VITE_FORMSPREE_ENDPOINT="https://formspree.io/f/your-form-id" -t class-resource-hub .
docker run --rm -p 5000:5000 -e MONGODB_URI="mongodb://host.docker.internal:27017/resourcehub" -e JWT_SECRET="replace-with-a-random-32-character-secret" -e JWT_REFRESH_SECRET="replace-with-another-random-32-character-secret" -e ADMIN_PASSWORD="replace-with-a-strong-password" class-resource-hub
```

Set `MONGODB_URI` to a MongoDB instance reachable by the container and provide
unique production JWT secrets and an administrator password. The Docker build
context excludes local environment files and dependency/build directories.

---

## 🗄 Database note: real MongoDB + embedded dev fallback

The application is **100% standard Mongoose** — models, references, indexes, validation, aggregation. In production, set `MONGODB_URI` and it connects to real MongoDB.

For development environments where no MongoDB is available, the server includes a compact **embedded MongoDB wire-protocol engine** (`server/src/db/embedded/`, speaking OP_MSG/OP_QUERY over TCP with an EJSON-persisted store). It auto-starts *only* when no MongoDB is reachable, so every feature — auth, CRUD, search, stats — runs identically. The integration test for the engine lives in `server/scripts/test-embedded.ts`.

---

## 📁 Project Structure

```
├── client/                  # React + Vite + Tailwind app
│   └── src/
│       ├── components/      # ui/ (design system), layout/, landing/, admin/, contact/, category/, resource/
│       ├── pages/           # Landing, Auth, Resources, student/, admin/
│       ├── hooks/           # useAuth, useTheme, useDebouncedValue
│       └── lib/             # api client, types, utils
└── server/                  # Express + Mongoose API
    ├── public/               # production client build served by Express
    └── src/
        ├── config/          # env, database connection
        ├── models/          # User, Category, Resource, RefreshToken
        ├── auth/            # password + token services
        ├── middleware/      # auth guards, validation, error handler
        ├── validators/      # Zod schemas
        ├── services/        # business logic
        ├── controllers/     # request handlers
        ├── routes/          # API router (rate limits, guards)
        ├── db/embedded/     # embedded MongoDB-compatible engine (dev fallback)
        └── scripts/         # seed, engine tests
```

---

## 🔌 API Overview

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | Public | Create student account |
| POST | `/api/auth/login` | Public | Log in |
| POST | `/api/auth/refresh` | Cookie | Rotate session |
| POST | `/api/auth/logout` | Cookie | Log out |
| GET | `/api/auth/me` | Student | Current user |
| GET | `/api/categories` | Public | List categories + counts |
| GET | `/api/categories/:slug` | Public | Category detail |
| GET | `/api/categories/:slug/resources` | Public | Category resources (search/sort/paginate) |
| GET | `/api/resources` | Public | List/search resources |
| GET | `/api/resources/:id` | Public | Resource detail |
| GET | `/api/dashboard/overview` | Student | Dashboard stats |
| POST/PATCH/DELETE | `/api/categories[/:id]` | **Admin** | Category CRUD |
| POST/PATCH/DELETE | `/api/resources[/:id]` | **Admin** | Resource CRUD |
| GET | `/api/admin/stats` | **Admin** | Admin analytics |

All mutations are protected server-side by role checks — hiding buttons in the UI is never the security boundary.

---

## 🔒 Security

- Server-side role-based access control on every admin operation
- bcrypt password hashing (cost 12), password policy validation
- Rotating refresh tokens stored hashed (SHA-256), httpOnly cookies
- Zod validation on every write endpoint, URL protocol allowlisting
- Rate limiting on auth and mutation endpoints
- Helmet security headers, CORS allowlist, JSON body limits
- Secrets via environment variables only

---

## 🔭 Future Scope

Designed for extension — future features on the roadmap (not yet implemented): semester-wise and subject-wise organization, PYQ management, student bookmarks, resource analytics & reporting, approval workflows, feedback, and academic progress tracking.

---

## 👨‍💻 Developer

Built with ❤️ by the ResourcesHub developer. Questions or feedback? Use the in-app contact button or open an issue.
#   R e s o u r c e H u b  
 
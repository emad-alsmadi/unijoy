# UniJoy Events — University Events Platform

UniJoy is a modern platform to discover, host, and manage university events across campuses. Students can explore and book events, hosts can create and manage events and venues, and admins oversee operations.

## Key Features

- **Multi-role access** — Admin, Host, and Student experiences
- **Event discovery** — Browse, filter, and view event details
- **Hosting tools** — Create events, manage categories, halls, schedules
- **Ticketing and payments** — Stripe-powered checkout and receipts
- **Email workflows** — Password reset and notifications via SendGrid
- **Authentication** — JWT-based login with role-aware access
- **Dashboards** — Personalized pages for hosts and admins
- **Media uploads** — Image upload with validation and storage
- **Reports** — Basic reporting and PDF generation
- **Responsive UI** — Dark mode-ready, accessible components

## Technology Stack

- **Frontend**
  - Next.js 15 (App Router, RSC)
  - React 19 + TypeScript
  - Tailwind CSS v4 + tw-animate-css
  - Radix UI primitives + shadcn/ui + lucide-react
  - TanStack Query for data fetching
  - React Hook Form + Zod validation

- **Backend**
  - Node.js + Express 4
  - MongoDB + Mongoose 8
  - Multer for image uploads
  - Stripe for payments
  - Nodemailer + SendGrid transport
  - JSON Web Tokens (JWT) auth
  - Node-Cron for scheduled jobs
  - PDFKit for PDF generation
  - express-validator for request validation

## Use Cases

- **Students** — Discover events, view details, and book tickets
- **Hosts** — Propose, create, and manage events and halls
- **Admins** — Approve hosts, moderate content, monitor reports

## Monorepo Structure

```
unijoy/
├── apps/
│   ├── website/               # Next.js app (App Router)
│   │   ├── app/               # Routes, layouts, pages (incl. /admin, /host, /user areas)
│   │   ├── components/        # UI components (shadcn/ui, Radix)
│   │   ├── context/           # Auth, i18n (ar/en), theme providers
│   │   ├── lib/               # API client, validation schemas
│   │   ├── locales/           # ar / en translations
│   │   ├── middleware.ts      # Role-based route protection
│   │   └── tests/             # Unit tests (node:test)
│   │
│   └── api/                   # Express API
│       ├── app.cjs            # Server entrypoint (port 8080)
│       ├── controllers/       # Route handlers
│       ├── services/          # Business logic (events, payments)
│       ├── routes/            # API routes
│       ├── models/            # Mongoose models
│       ├── middleware/        # Auth, CORS, rate limiting, errors
│       ├── jobs/              # Scheduled jobs (node-cron)
│       ├── util/              # Helpers (e.g., hall conflict checks)
│       └── tests/             # Integration tests (node:test + MongoDB)
│
├── docs/                      # Guides and archived reports
└── .github/workflows/ci.yml   # CI: tests, lint, typecheck, build, audit
```

## Getting Started

### Prerequisites

- Node.js 24 (CI uses 24; the website tests rely on Node's built-in TypeScript support)
- MongoDB running locally (`mongodb://127.0.0.1:27017`), or use `docker compose up` for API + MongoDB

### Install (npm workspaces, from the repository root)

```bash
npm install
```

### 1) API (`apps/api`, Express)

```bash
# Create apps/api/.env from the documented template, then fill in your values
cp apps/api/.env.example apps/api/.env

npm run dev:api          # nodemon, http://localhost:8080
# or: npm run start:api

# Optional: create/promote an admin account
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD='Strong#Pass1' npm run create-admin --workspace=apps/api
```

Health check: `GET http://localhost:8080/health` · API docs (non-production): `http://localhost:8080/api/docs`

### 2) Website (`apps/website`, Next.js)

```bash
npm run dev:website      # http://localhost:3000
```

In the browser the website calls the API through its own `/api/backend/*` proxy, so no CORS setup is needed locally.

### Payments (Stripe)

Paid registrations are granted only after Stripe confirms the payment. Set `STRIPE_SECRET_KEY`, and for the webhook
`STRIPE_WEBHOOK_SECRET`, with a webhook endpoint at `POST /webhook` subscribed to
`checkout.session.completed`, `checkout.session.async_payment_succeeded` and `checkout.session.expired`.

## Quality checks

```bash
npm test             # API integration tests (needs MongoDB) + website unit tests
npm run lint         # website ESLint
npm run typecheck    # website TypeScript
npm run build        # website production build
```

API tests create a throwaway database per test file (`TEST_MONGODB_URL`, default `mongodb://127.0.0.1:27017`)
and never call Stripe or SendGrid. CI (`.github/workflows/ci.yml`) runs all of the above on every push and pull
request, and every step is blocking.

## API Overview

- Base URL: `http://localhost:8080`
- Major route groups: `/auth`, `/events`, `/users`, `/host`, `/halls`, `/host-categories`, `/profile`, `/reports`, `/admin`, `/webhook`, `/health`

## Notes

- Authentication is JWT-based (`Authorization: Bearer <token>`); roles are `user`, `host` and `admin`.
- Login is rate limited (failed attempts only); configure limits with `AUTH_RATE_LIMIT_MAX` / `RATE_LIMIT_MAX`.
## License

This project is provided as-is for educational and portfolio use.

# Nexus CRM — Enterprise CRM System

[![CI](https://github.com/ramsy97/Enterprise-CRM-System-Full-Stack-Web-Application/actions/workflows/ci.yml/badge.svg)](https://github.com/ramsy97/Enterprise-CRM-System-Full-Stack-Web-Application/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![NestJS](https://img.shields.io/badge/backend-NestJS-e0234e) ![Next.js 15](https://img.shields.io/badge/frontend-Next.js%2015-black) ![PostgreSQL](https://img.shields.io/badge/db-PostgreSQL-4169e1) ![Prisma](https://img.shields.io/badge/orm-Prisma-2d3748)

A production-ready enterprise CRM built to the functional spec in [`docs/PRD.md`](docs/PRD.md), with a UI following the "Kinetic Enterprise" design system ([`docs/DESIGN.md`](docs/DESIGN.md)).

## Stack

| Layer     | Technology |
|-----------|------------|
| Backend   | NestJS 11, Prisma ORM, PostgreSQL, JWT auth (access + rotating refresh tokens), Swagger |
| Frontend  | Next.js 15 (App Router), React 19, Tailwind CSS 3, TanStack Query 5, Zustand, Recharts |
| Database  | PostgreSQL (`nexus_crm`) |

## Quick Start

### Prerequisites
- Node.js 20+
- PostgreSQL running locally with a `nexus_crm` database

### Backend (port 3001)

```bash
cd backend
npm install

# .env must contain:
# DATABASE_URL="postgresql://postgres:postgres@localhost:5432/nexus_crm?schema=public"
# JWT_SECRET / JWT_REFRESH_SECRET / SMTP_* / PORT=3001

npm run prisma:generate
npm run prisma:migrate      # apply schema
npm run prisma:seed         # demo data + users
npm run start:dev           # http://localhost:3001/api, Swagger at /docs
```

> **Gotcha:** after regenerating the Prisma client, restart the dev server — NestJS watch mode keeps a stale client in memory.

### Frontend (port 3000)

```bash
cd frontend
npm install
npm run dev                 # http://localhost:3000
```

`frontend/.env.local` sets `NEXT_PUBLIC_API_URL=http://localhost:3001/api`.

## Demo Accounts

All passwords: `Password123!`

| Email                     | Role             | Name          |
|---------------------------|------------------|---------------|
| admin@example.com         | SUPER_ADMIN      | System Admin  |
| salesmanager@example.com  | SALES_MANAGER    | Budi Santoso  |
| sales@example.com         | SALES            | Ramy Hakim    |
| sales2@example.com        | SALES            | Dian Purnama  |
| marketing@example.com     | MARKETING        | Sari Dewi     |
| support@example.com       | CUSTOMER_SERVICE | Agus Pratama  |
| support2@example.com      | CUSTOMER_SERVICE | Lina Ningsih  |
| management@example.com    | MANAGEMENT       | Hendra Wijaya |

## Modules

- **Dashboard** — role-specific KPIs (management / sales / marketing / customer service)
- **Customers & Contacts** — CRUD, detail view with related opportunities and timeline
- **Leads** — scoring, status pipeline, convert-to-customer+opportunity flow
- **Opportunities** — kanban pipeline board, weighted forecast
- **Quotations** — server-side pricing from product catalog, item + quote-level discounts, tax; approval workflow (discount > configurable threshold → PENDING_APPROVAL; owner cannot approve own quote; manager approval requires comments); lifecycle DRAFT → PENDING_APPROVAL → APPROVED → SENT → ACCEPTED/REJECTED
- **Tickets** — SLA windows per priority (CRITICAL 4h / HIGH 8h / MEDIUM 24h / LOW 72h), AT_RISK at >80% elapsed, BREACHED past deadline; comments and resolution flow
- **Campaigns & Activities** — marketing campaigns with budget/ROI tracking; activity scheduling and completion
- **Reports** — sales, customers, leads, marketing, support tabs with date filtering
- **Admin** — user management, roles permission matrix, audit logs
- **Notifications** — in-app notifications with unread badge

## Security Model

- JWT access token (15m) + refresh token (7d) with rotation on refresh; refresh tokens stored hashed (SHA-256)
- RBAC: permissions stored as `module:action` pairs per role; enforced by a route guard + decorator (`@Permissions('quotations:approve')`)
- Permission strings are case-insensitive at enforcement time (DB stores uppercase actions)
- SUPER_ADMIN bypasses all checks
- All significant mutations recorded in an immutable audit log
- Quotation totals are always computed server-side from catalog prices — client values are never trusted

## Testing

```bash
cd backend
npm test                    # unit tests (auth flows, SLA state machine, ticket numbering)
npx tsc --noEmit            # type check
npx eslint "{src,test}/**/*.ts"
```

Frontend: `npx next build` runs type checking over all routes.

## API

Swagger UI: http://localhost:3001/docs — all endpoints under the `/api` prefix return `{ data, meta }` for lists.

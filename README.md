# PartPilot

A multi-tenant SaaS app for car parts businesses. Manage inventory, customers, orders, and suppliers — all in one place, with each company's data completely isolated.

---

## What it does

**Inventory** — Add parts with SKU, pricing, stock levels, and reorder thresholds. Adjust stock manually with a reason. Every stock change is recorded with a full history.

**Customers & CRM** — Track customers, their vehicles, and their order history. Add notes, log calls and visits, and follow the full timeline of each relationship.

**Sales Orders** — Create orders, add parts, apply discounts and tax. Confirming an order deducts stock atomically. Cancelling a confirmed order restores it.

**Purchase Orders** — Order stock from suppliers. Marking a PO as received automatically increases inventory quantities.

**Suppliers** — Manage your supplier network. See which parts they supply and their purchase history.

**Team** — Invite staff by email. Owners and admins can manage team members and assign roles.

**Dashboard** — Quick overview of stock levels, low-stock alerts, pending orders, and recent activity.

---

## Tech stack

- **Next.js 16** (App Router) + TypeScript
- **PostgreSQL** + Prisma ORM
- **NextAuth.js** (JWT, credentials)
- **Tailwind CSS**

---

## Getting started

### Prerequisites

- Node.js 20+
- PostgreSQL running locally (or via Docker)

### Setup

```bash
# Install dependencies
npm install

# Create the database (if using local postgres)
psql -d postgres -c "CREATE ROLE partpilot WITH LOGIN PASSWORD 'partpilot';"
psql -d postgres -c "CREATE DATABASE partpilot OWNER partpilot;"
psql -d postgres -c "ALTER ROLE partpilot CREATEDB;"

# Run migrations
npm run db:migrate

# Seed with demo data
npm run db:seed

# Start
npm run dev
```

App runs at **http://localhost:3000**

### Docker (database only)

```bash
docker compose up -d
npm run db:migrate
npm run db:seed
npm run dev
```

---

## Demo accounts

After seeding, these accounts are ready to use:

| Email | Password | Role |
|---|---|---|
| owner@autopartspro.com | password123 | Owner |
| admin@autopartspro.com | password123 | Admin |
| staff@autopartspro.com | password123 | Staff |

---

## Roles

| | Owner | Admin | Staff |
|---|---|---|---|
| Inventory | ✓ | ✓ | ✓ |
| Customers | ✓ | ✓ | ✓ |
| Orders | ✓ | ✓ | ✓ |
| Suppliers | ✓ | ✓ | view |
| Team management | ✓ | ✓ | — |
| Settings | ✓ | ✓ | — |

---

## Useful scripts

```bash
npm run dev          # Start development server
npm run build        # Production build
npm run db:migrate   # Run new migrations
npm run db:seed      # Re-seed demo data (clears existing)
npm run db:studio    # Open Prisma Studio (database GUI)
npm run db:reset     # Reset database and re-run migrations
```

---

## Project structure

```
src/
├── app/
│   ├── (auth)/          # Login, signup, invite pages
│   ├── (dashboard)/     # All authenticated pages
│   └── api/             # REST API routes
├── components/          # UI components by feature
├── lib/                 # Prisma client, auth, utils, validation
└── types/               # TypeScript type extensions
prisma/
├── schema.prisma        # Data models
└── seed.ts              # Demo data
```

---

## Business rules worth knowing

- **Tenant isolation** — every database query is scoped to the authenticated user's tenant. The tenant ID always comes from the server-side session, never from the client.
- **Stock can't go negative** — confirmed orders validate stock before deducting.
- **Inventory changes are always recorded** — every adjustment, sale, and purchase receipt creates a `StockMovement` entry.
- **Order totals are calculated server-side** — the client shows a preview, but the server recomputes on save.
- **Archived parts can't be added to new orders.**

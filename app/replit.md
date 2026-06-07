# Workspace

## Overview

pnpm workspace monorepo for the **Stockyard** inventory management system — a web app for tracking products, stock levels, categories, suppliers, and stock movements (in/out/adjustments) with a dashboard, low-stock alerts, recent activity, category breakdown, top-value items, and a 30-day movement trend.

## Artifacts

- `artifacts/inventory` — React + Vite frontend (the "Stockyard" UI), served at `/`
- `artifacts/api-server` — Express 5 + Drizzle ORM API, served at `/api`
- `artifacts/mockup-sandbox` — design sandbox

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **TypeScript version**: 5.9
- **Frontend**: React + Vite, Tailwind, shadcn/ui, wouter, TanStack Query, recharts, react-hook-form
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Domain model

- `categoriesTable` — id, name, description
- `suppliersTable` — id, name, contactName, email, phone, address
- `itemsTable` — id, sku, name, description, categoryId, supplierId, unitPrice, quantity, reorderLevel, location, imageUrl, createdAt
- `movementsTable` — id, itemId, type ("in" | "out" | "adjustment"), quantity, note, createdAt

Movements always update `items.quantity` atomically (in adds, out subtracts, adjustment sets the value).

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed-inventory` — wipe and reseed inventory demo data

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

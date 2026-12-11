# Basa Vara

Basa Vara is a Vue 3/Vite rental marketplace frontend with an Express REST API and PostgreSQL/Prisma data model.

## Local setup

1. Install Node.js 20+ and PostgreSQL 15+.
2. Create a database named `basa_vara` and copy `.env.example` to `.env`.
3. Run `npm install`, then `npm run db:generate`.
4. Apply the checked-in initial migration with `npm run db:migrate`.
5. Run `npm run db:seed` to create local development accounts.
6. Start the API with `npm run server` and the frontend separately with `npm run dev`.

The login page calls the Basa Vara API at `POST /api/auth/login`. Local seeded accounts (only for a non-production database):

| Role | Email | Password |
|---|---|---|
| Admin | `admin@basavara.local` | `DevAdmin!2026` |
| Tenant | `tenant@basavara.local` | `DevTenant!2026` |
| Landlord | `landlord@basavara.local` | `DevLandlord!2026` |

Change these sample credentials in `.env` before sharing a development environment. The seed script runs only when `NODE_ENV=development` and refuses in all other modes.

The API listens on port 3000; Vite uses port 5173 (or the next available port). The frontend defaults to `/api`, which Vite proxies to `API_PROXY_TARGET` at `http://localhost:3000`. Set `VITE_API_URL` to an absolute API URL only when you need a direct cross-origin request. Configure `DATABASE_URL` and the exact `FRONTEND_URL` for the deployment. The API uses an HttpOnly session cookie. Serve both origins over HTTPS in production and set `NODE_ENV=production`.

## Current implementation boundary

The API currently implements registration/login/logout/current-session, public property search/detail, landlord property create/update ownership checks, server-side contact unlock with wallet debit and ledger entry, wallet balance/history, and an admin overview count endpoint. Database models cover additional marketplace domains, but their API workflows, migrations, providers, and frontend service connections are not yet complete. Do not use this implementation for production financial transactions until a payment provider and signed webhook flow are configured and verified.

The audit in `BASA_VARA_PROJECT_AUDIT.md` remains the source of outstanding production-readiness findings.

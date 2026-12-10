# PashuMitra — Comprehensive Project Overview & Technical Status

This document provides an up-to-date overview of the **PashuMitra — AI-Powered Dairy Farm Management and Decision Support Platform** codebase, detailing its architecture, database schema, preserved and enhanced modules, newly implemented capabilities, role-based access control, AI Copilot upgrade, verification status, and excluded/future scope.

---

## 1. Project Summary

**PashuMitra** is a full-stack, multi-tenant dairy farm management and AI decision support platform built to digitize livestock operations, workforce records, photo-based farm monitoring, and multi-farm analytics. It supports three hierarchical authentication levels (**Super Admin**, **Farm Owner / Multi-Farm Manager**, and **Farm Manager / Supervisor**) and enables authorized users to manage farms, livestock inventory, clinical health records, vaccinations, feed rations, morning/evening milk yields, breeding cycles, expenses, sales, workforce records, photo monitoring evidence, CSV/PDF reports, multi-farm comparisons, and an evidence-grounded AI Copilot.

---

## 2. Architecture & Tech Stack

The repository is a decoupled monorepo with a Node.js + Express + TypeScript REST API (`backend/`) and a Vite + React 18 + TypeScript SPA (`frontend/`), backed by **PostgreSQL** (`backend/prisma/schema.prisma`) with a preserved **SQLite** fallback (`backend/prisma/schema.sqlite.prisma` loaded dynamically when `DATABASE_URL` begins with `file:`).

```text
┌────────────────────────────────────────────────────────┐
│                   Vite + React 18 SPA                  │
│     TypeScript, Tailwind CSS, React Query, Recharts    │
└───────────────────────────┬────────────────────────────┘
                            │ Axios HTTP API (JWT + Refresh Cookie)
                            ▼
┌────────────────────────────────────────────────────────┐
│               Node.js + Express.js REST API            │
│       TypeScript (ESM), Zod, Helmet, Rate Limiter      │
└───────────────────────────┬────────────────────────────┘
                            │ Prisma ORM
                            ▼
┌────────────────────────────────────────────────────────┐
│     PostgreSQL Database (or SQLite Fallback dev.db)    │
└────────────────────────────────────────────────────────┘
```

### Technology Breakdown

| Layer | Component / Package | File Reference | Purpose |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | React 18 + TypeScript | `frontend/src/App.tsx` | SPA routing, layout shell, role-gated admin route, and providers |
| **Build Tool** | Vite | `frontend/vite.config.ts` | Dev server (`/api` proxy) and production bundler |
| **Styling System** | Tailwind CSS | `frontend/tailwind.config.js` | Agricultural green/neutral design system |
| **Auth & State** | React Context + `@tanstack/react-query` | `frontend/src/context/AuthContext.tsx` | Session verification, role helpers, logout, and query caching |
| **HTTP Client** | Axios | `frontend/src/services/api.ts` | Centralized `VITE_API_URL` base URL (dev fallback `http://localhost:5000`), Bearer token injection, and queued 401 refresh interceptor |
| **Visualizations** | Recharts | `frontend/src/pages/Dashboard.tsx` | Line, bar, farm-comparison, and donut charts |
| **Document Export** | jsPDF & jsPDF-AutoTable | `frontend/src/utils/pdfExport.ts` | Client-side PDF table export and CSV generation |
| **Backend API** | Express.js + TypeScript (ESM) | `backend/src/app.ts` | REST endpoints (`8mb` JSON limit for monitoring photos), `trust proxy`, normalized `FRONTEND_URL` CORS (`credentials: true`), security middleware, and error handling |
| **Access Control** | Hierarchical RBAC + Farm Assignments | `backend/src/utils/accessControl.ts` | Role helpers and READ/WRITE farm-level scoping |
| **Validation & Security** | Zod, JWT, bcryptjs, Helmet, Rate-Limit | `backend/src/validators/index.ts` | Schema validation, password hashing, and API hardening |
| **Database ORM** | Prisma ORM | `backend/prisma/schema.prisma` | PostgreSQL schema (+ `schema.sqlite.prisma` runtime fallback in `backend/src/utils/prisma.ts`) |
| **AI Decision Engine** | Evidence-Grounded Copilot + Forecasting + LLM | `backend/src/ai/` | Diagnostic record retriever, forecasting, anomaly detection, simulation, greeting/0-farm onboarding, and Groq (`openai/gpt-oss-120b` / `GROQ_MODEL`) / Gemini / deterministic Copilot |
| **Testing** | Vitest + Supertest | `backend/vitest.config.ts` | End-to-end API integration test suite |

---

## 3. Database Schema & Seeding

The Prisma schemas (`backend/prisma/schema.prisma` for PostgreSQL and `backend/prisma/schema.sqlite.prisma` for SQLite) model multi-tenant ownership, farm assignments, workforce records, photo monitoring, operational livestock modules, and AI artifacts:

```text
User (1) [isActive, role]
  │
  ├── Farm (N) [milkPricePerLiter]
  │     ├── FarmAssignment (N) [userId, farmId, role]
  │     ├── WorkforceMember (N) [staffCode, name, position, responsibilities, status, joiningDate]
  │     ├── FarmMonitoringPhoto (N) [category, title, notes, imageUrl, latitude, longitude, accuracyMeters, capturedAt, uploadedById]
  │     ├── Animal (N)
  │     │     ├── HealthRecord (N)
  │     │     ├── Vaccination (N)
  │     │     ├── FeedRecord (N)
  │     │     ├── MilkProduction (N)
  │     │     ├── BreedingRecord (N)
  │     │     ├── AnimalSale (N)
  │     │     ├── AIRecommendation (N) [SetNull]
  │     │     └── AIAnomaly (N) [SetNull]
  │     ├── Expense (N)
  │     ├── AIRecommendation (N) [Cascade]
  │     ├── AIAnomaly (N) [Cascade]
  │     └── AIBriefing (N) [Cascade]
  │
  ├── FarmAssignment (N) [Assigned Manager/Supervisor Farms]
  ├── FarmMonitoringPhoto (N) [UploadedBy]
  ├── Notification (N)
  └── AIConversation (N)
        └── AIConversationMessage (N)
```

- **Synthetic Dataset & Seeding**: `generate_dataset.js` generates CSV datasets in `dataset/`. Both `backend/prisma/seed.cjs` and `backend/prisma/seed.ts` perform idempotent seeding (preserving existing registered users) for demo accounts (`farmer@gmail.com`, `admin@gmail.com`, `manager@gmail.com` plus `@example.com` aliases), 5 farms with per-farm `milkPricePerLiter` (`₹52`, `₹50`, `₹54`, `₹51`, `₹53`), `FarmAssignment` links, `23` `WorkforceMember` records, `18` geo-tagged `FarmMonitoringPhoto` entries across all 6 categories, `20` showcase lactating animals alongside historical CSV records, `600` 30-day milk logs & `600` feed logs with diagnostic anomalies, `40` categorized expenses, plus health, vaccination, and breeding records. `backend/prisma/migrate_sqlite_to_pg.js` supports migrating local SQLite data to PostgreSQL.

---

## 4. Module Breakdown

### Backend (`backend/src/`)

| Module | Location | Responsibilities |
| :--- | :--- | :--- |
| **Authentication & RBAC** | `controllers/authController.ts`<br/>`middleware/authMiddleware.ts`<br/>`utils/accessControl.ts` | Registration (enforces `FARMER` role), bcrypt hashing, active-account (`isActive`) enforcement on login/refresh, 15m JWT Access Token, 7d HTTP-only Refresh Cookie (`sameSite: 'none'`, `secure: true` in production for cross-origin Render deployments), and `getFarmWhereForUser` / `checkFarmAccess` enforcement (`SUPER_ADMIN`/`ADMIN`, `FARM_OWNER`/`MULTI_FARM_MANAGER`/`FARMER`, `FARM_MANAGER`/`SUPERVISOR`). |
| **Super Admin** | `controllers/adminController.ts`<br/>`routes/adminRoutes.ts` | Platform-wide overview (`/api/admin/overview`), user listing/role/status updates (`/api/admin/users`), and `FarmAssignment` management (`/api/admin/assignments`). |
| **Farm Management** | `controllers/farmController.ts` | Multi-location farm CRUD with ownership/assignment scoping, per-farm `milkPricePerLiter`, and `_count` summaries (animals, expenses, workforce, monitoring photos). |
| **Workforce Management** | `controllers/workforceController.ts`<br/>`routes/workforceRoutes.ts` | Farm-record staff management (non-login records) with unique `staffCode` per farm, contact info, role/position, responsibilities, joining date, status (`ACTIVE`/`INACTIVE`/`ON_LEAVE`), total/farm-wise summaries, and farm/status/position/search filters. |
| **Farm Monitoring (Photo Evidence)** | `controllers/monitoringController.ts`<br/>`routes/monitoringRoutes.ts` | Photo-evidence upload/listing/deletion across `HYGIENE`, `CLEANING`, `MAINTENANCE`, `ANIMAL_AREA`, `FEED_STORAGE`, and `WATER_FACILITY`, storing farm association, timestamp, uploader identity, and optional browser GPS coordinates (without fabricating coordinates or blocking uploads when GPS is unavailable). |
| **Livestock Inventory** | `controllers/animalController.ts` | Paginated search/filtering (species, breed, gender, status, farm), sorting, unique tag checks, and 360° individual animal record retrieval. |
| **Health & Vaccinations** | `controllers/healthController.ts`<br/>`controllers/vaccinationController.ts` | Medical diagnoses/treatments and immunization tracking with `?farmId=`, `upcoming`, and `overdue` filters plus automatic notification generation (`syncUserNotifications`). |
| **Feed & Milk Production** | `controllers/feedController.ts`<br/>`controllers/milkController.ts` | Paginated fodder/concentrate logs and morning/evening milking logs with farm filtering (`?farmId=`) and server-computed `totalLiters`. |
| **Breeding, Expenses & Sales** | `controllers/breedingController.ts`<br/>`controllers/expenseController.ts`<br/>`controllers/salesController.ts` | Insemination/pregnancy tracking, farm expense CRUD, and atomic animal sale transactions (`ACTIVE` → `SOLD` inside `prisma.$transaction`), all with `?farmId=` support. |
| **Dashboard & Reports** | `controllers/dashboardController.ts`<br/>`controllers/reportController.ts` | Farm-scoped dashboard KPIs (`activeWorkforceCount`, `monitoringPhotosCount`, per-farm `milkPricePerLiter` revenue), 45-day milk production trend, multi-farm comparison (`GET /api/dashboard/farm-comparison`), and 9-module date-ranged report datasets (`milk`, `expenses`, `feed`, `health`, `vaccinations`, `breeding`, `sales`, `workforce`, `monitoring`). |
| **Notifications** | `controllers/notificationController.ts`<br/>`services/notificationService.ts` | Automatic daily alert sync (`syncUserNotifications`) scoped via `getFarmWhereForUser` for overdue vaccinations and recent health issues. |
| **AI Decision Support & Copilot** | `controllers/aiController.ts`<br/>`src/ai/copilot/*`<br/>`src/ai/*` | Evidence-grounded Copilot (`contextRetriever.ts`, `diagnosticEngine.ts`, `farmCopilot.ts`, `geminiService.ts`) with conversational greeting & 0-farm onboarding handling, Groq (`openai/gpt-oss-120b` / `GROQ_MODEL`) / Gemini / deterministic synthesis, single-farm or consolidated multi-farm (`scope: 'ALL'`) queries, Confirmed Findings vs. Possible Contributing Factors separation, conversational `conversationId` follow-ups, plus milk/profit forecasting, anomaly detection, ration optimization, and What-If simulation using each farm's configured `milkPricePerLiter`. |

### Frontend (`frontend/src/`)

- **Core Layout & Navigation**: `layouts/MainLayout.tsx` wraps `Sidebar.tsx` (role-aware navigation including **Workforce**, **Farm Monitoring**, and admin-only **Super Admin**), `Navbar.tsx` (with global animal search and `NotificationsDropdown.tsx`), and the floating `AICopilotChat.tsx` (supports individual farm selection, `ALL` farms consolidated analysis, and direct greeting/0-farm queries to `/api/ai/copilot`).
- **Operational Pages**: `Dashboard.tsx` (farm scope selector, KPI cards, Multi-Farm Comparison chart/table, Latest Monitoring Photos strip, and milk/expense charts), `Farms.tsx` (including per-farm `milkPricePerLiter`), `Workforce.tsx`, `FarmMonitoring.tsx` (optional browser GPS capture + category/farm filters + gallery), `SuperAdmin.tsx`, `Animals.tsx`, `AnimalDetail.tsx`, `Health.tsx`, `Vaccinations.tsx`, `Feed.tsx`, `MilkProduction.tsx`, `Breeding.tsx`, `Expenses.tsx`, `Sales.tsx`, and `Settings.tsx`.
- **Analytics & AI Pages**: `Reports.tsx` (9-module CSV/PDF exports + farm filtering + AI Watchlist tab) and `AIInsights.tsx`.

---

## 5. Verification Status

Latest verified checks across the workspace:

- **Backend Typecheck (`npm.cmd run typecheck`)**: Passes (`tsc --noEmit`, exit code `0`).
- **Backend Build (`npm.cmd run build`)**: Passes (`prisma generate && tsc`, exit code `0`; `postinstall` also runs `prisma generate` for Render deployments).
- **Frontend Typecheck (`npm.cmd run typecheck`)**: Passes (`tsc --noEmit`, exit code `0`).
- **Frontend Production Build (`npm.cmd run build`)**: Passes (`tsc && vite build`, exit code `0`).
- **Backend Integration Suite (`npm.cmd test`)**: Vitest executes 4 test suites / 11 tests (`auth.test.ts`: 5, `tenant.test.ts`: 3, `modules.test.ts`: 1, `ai.test.ts`: 2) against an ephemeral SQLite database (`schema.sqlite.prisma` with `NODE_ENV=test`), verifying authentication, multi-tenant farm/assignment isolation, Super Admin controls, Workforce, Monitoring, operational modules, Dashboard/Reports, and upgraded Copilot diagnostics & 0-farm greeting flows.
- **Seed Idempotency**: Verified double-execution of `node prisma/seed.cjs` (`SEED_RUN1=0`, `SEED_RUN2=0`) against an ephemeral SQLite schema.

---

## 6. External Credentials & Future Scope

### Optional / Runtime Configuration

- **PostgreSQL Connection**: Requires configuring `DATABASE_URL` in `backend/.env` when deploying to PostgreSQL (SQLite `file:` URLs work locally out of the box).
- **LLM API Keys (Optional)**: `GROQ_API_KEY` or `GEMINI_API_KEY` can be configured in `backend/.env` for LLM synthesis in `AICopilotChat` / briefings; when absent, the Copilot falls back cleanly to its deterministic evidence-grounded `diagnosticEngine.ts`.

### Explicitly Excluded From Current Phase (Future Possibilities)

- External dairy market intelligence (live milk price feeds, feed/fodder market price APIs, government scheme portals).
- AI image analysis on monitoring photographs.
- CCTV / live video surveillance or IoT sensor hardware integration.
- Complex offline PWA background synchronization.
- Automated WhatsApp/SMS notification gateways.

# Dairy Farm Management System — Comprehensive Overview & Technical Roadmap

This document provides a thorough overview of the **Dairy Farm Management System** codebase, detailing system architecture, module capabilities, database schema, security assessment, performance bottlenecks, and a prioritized technical improvement roadmap.

---

## 🏢 1. Project Summary

The **Dairy Farm Management System** is a full-stack, multi-tenant agricultural web application designed to digitize dairy farm operations and livestock tracking. It enables farmers and administrators to monitor cattle inventory, medical health histories, vaccination compliance, daily fodder consumption, milk yields, breeding cycles, farm expenditures, and commercial animal sales.

---

## 🏗️ 2. Architecture & Tech Stack

The application is structured as a decoupled monorepo containing a Node.js Express REST API backend and a Vite-powered React 18 frontend, backed by **PostgreSQL** (with local **SQLite** fallback) via **Prisma ORM**.

```text
┌────────────────────────────────────────────────────────┐
│                   Vite + React 18 SPA                  │
│             TypeScript, Tailwind CSS, Recharts         │
└───────────────────────────┬────────────────────────────┘
                            │ Axios HTTP API Requests (JWT Auth)
                            ▼
┌────────────────────────────────────────────────────────┐
│               Node.js + Express.js REST API            │
│            TypeScript, Zod Input Validation            │
└───────────────────────────┬────────────────────────────┘
                            │ Prisma ORM
                            ▼
┌────────────────────────────────────────────────────────┐
│         PostgreSQL Database (or SQLite dev.db)         │
└────────────────────────────────────────────────────────┘
```

### Technology Breakdown

| Layer | Component / Package | File Reference | Purpose |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | React 18 + TypeScript | `frontend/src/App.tsx` | SPA rendering and routing |
| **Build Tool** | Vite | `frontend/vite.config.ts` | Fast module bundler and dev server |
| **Styling System** | Tailwind CSS | `frontend/tailwind.config.js` | Glassmorphic agricultural theme |
| **Routing & Auth** | React Router v6 + Auth Context | `frontend/src/context/AuthContext.tsx` | Route protection & auth state management |
| **Theme / Display** | Theme Context | `frontend/src/context/ThemeContext.tsx` | UI light/dark mode configuration and toggle control |
| **State Caching** | @tanstack/react-query | `frontend/src/App.tsx` | Server-state caching and deduplication |
| **Visualizations** | Recharts | `frontend/src/pages/Dashboard.tsx` | Interactive line, bar, pie, and donut charts |
| **Document Export** | jsPDF & jsPDF-AutoTable | `frontend/src/pages/Reports.tsx` | Client-side PDF generation & CSV exports |
| **Backend API** | Express.js + TypeScript | `backend/src/app.ts` | RESTful API routes & error handling |
| **Database ORM** | Prisma ORM | `backend/prisma/schema.prisma` | Data modeling, migrations, and queries |
| **Database Engine** | **PostgreSQL** | PostgreSQL instance | Primary database engine for development and deployment (with SQLite fallback) |
| **Security & Auth** | Zod + JWT + bcryptjs + Helmet | `backend/src/validators/index.ts` | Input schema validation & password hashing |

---

## 🗄️ 3. Database Schema & Relationships

The database schema defined in `backend/prisma/schema.prisma` enforces multi-tenancy and cascade deletion across related records.

```text
User (1)
  │
  ├── Farm (N)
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
  ├── Notification (N)
  └── AIConversation (N)
        └── AIConversationMessage (N)
```

---

## 🧩 4. Module Breakdown

| Module | Location | Responsibilities |
| :--- | :--- | :--- |
| **Authentication** | `backend/src/controllers/authController.ts` | Registration, bcrypt password hashing, 15m Access Token + 7d HTTP-only Refresh Cookie, `/api/auth/me`. |
| **Farm Management** | `backend/src/controllers/farmController.ts` | Multi-location farm management with state/district details. |
| **Livestock Inventory** | `backend/src/controllers/animalController.ts` | Tag search, species/breed/gender/status filters, age/weight sorting, animal 360 profile. |
| **AI Decision Support** | `backend/src/controllers/aiController.ts` | 7/14/30-day milk/profit forecasting, health anomaly detection, feed ration optimization, automated recommendations, daily briefings generation, and AI Copilot chatbot integration. |
| **Notifications** | `backend/src/controllers/notificationController.ts` | Smart alert notifications with unread badge counter (`🔔`). |
| **Clinical Health & Vaccines** | `backend/src/controllers/healthController.ts`<br/>`backend/src/controllers/vaccinationController.ts` | Medical condition logging, vaccination schedules, overdue vaccination count alerts. |
| **Feed & Milk Yields** | `backend/src/controllers/feedController.ts`<br/>`backend/src/controllers/milkController.ts` | Feed intake, morning/evening milk production tracking, yield trend calculations. |
| **Breeding & Sales** | `backend/src/controllers/breedingController.ts`<br/>`backend/src/controllers/salesController.ts` | AI / Natural breeding, delivery prediction, sale records with atomic status change (`ACTIVE` ➔ `SOLD`). |
| **Expenses** | `backend/src/controllers/expenseController.ts` | Recording, tracking, and categorization of expenditures (feed, medical, general, breeding) with farm-level mapping. |
| **Analytics & Reports** | `backend/src/controllers/dashboardController.ts`<br/>`backend/src/controllers/reportController.ts` | Aggregated dashboard KPIs, monthly revenue/profit calculations, 6 Recharts visual charts, custom range reporting, CSV exports, PDF report generation. |

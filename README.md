# PashuMitra

PashuMitra is an AI-powered dairy farm management and decision support platform designed to help farmers manage livestock, monitor animal health, track milk production, optimize feed, manage breeding activities, analyze expenses, generate reports, and make data-driven farm decisions.

"PashuMitra" is inspired by the Indian/Sanskrit-rooted concept of "Pashu" (livestock/animals) and "Mitra" (friend/companion), representing an intelligent digital companion for livestock and dairy farm management.

---

## 🌟 Key Features & Capabilities

- **Database & Persistence (SQLite)**:
  - Database: **SQLite** (`file:./dev.db`) managed via **Prisma ORM**.
  - No external PostgreSQL service dependency required.

- **Security & Hardened Authentication**:
  - Fail-safe startup enforcing `JWT_SECRET` environment variables.
  - Short-lived Access Tokens (15 mins) paired with secure HTTP-only Refresh Tokens (7 days).
  - Rate limiting via `express-rate-limit` on authentication endpoints.
  - Global security headers via `helmet` and strict CORS origin controls.
  - Multi-tenant data isolation guaranteeing farmers access only their authorized farms/animals.

- **AI-Powered Decision Support & Analytics**:
  - **Milk Yield Forecast Model**: Predicts 7-day milk production output (Liters/day) with confidence indicators based on historical yield curves, age, breed, and feed intake.
  - **Health Risk Estimation**: Multi-factor AI risk assessment (`LOW`, `MEDIUM`, `HIGH`) evaluating recent yield drops, sickness history, and overdue vaccination schedules.
  - **AI Insights & Smart Alerts**: Automated watchlist highlighting low producers, health anomalies, and overdue immunization tasks.

- **Notifications & Smart Alert Engine**:
  - Dedicated notification model and badge UI (`🔔`).
  - Pluggable `NotificationService` abstraction supporting dev mock logger and live Twilio SMS / WhatsApp providers.

- **Database Performance & Optimization**:
  - Composite indexes on high-frequency query paths (`[farmId, status]`, `[animalId, productionDate]`, `[animalId, feedDate]`, `[nextDueDate]`).
  - Structured server-side pagination metadata across list endpoints (`?page=1&limit=20`).
  - `@tanstack/react-query` integration for frontend request caching, automatic refetching, and state deduplication.

- **Offline PWA & Sync Capabilities**:
  - Offline local record store for rural environments with auto-sync upon network restoration.

- **Automated Testing Suite**:
  - Integration test suite powered by **Vitest** and **Supertest** covering Auth, Tenant Isolation, Animal CRUD, Milk logs, Expenses, and AI endpoints.

- **Containerization & Deployment**:
  - Dockerfiles for backend and frontend SPA.
  - `docker-compose.yml` for unified local/production orchestration (SQLite + Express + Nginx Frontend).

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: React 18 with TypeScript & Vite
- **State & Caching**: `@tanstack/react-query` & React Context
- **Styling**: Tailwind CSS with custom glassmorphic agricultural design system
- **Routing**: React Router v6
- **Data Fetching**: Axios with refresh token interceptors
- **Visualizations**: Recharts
- **Document Export**: jsPDF & jsPDF-AutoTable

### Backend
- **Runtime**: Node.js & Express.js with TypeScript (ES Modules)
- **Security**: JWT, bcryptjs, Helmet, Express-Rate-Limit, Cookie-Parser
- **Database & ORM**: **SQLite** via **Prisma ORM** (`file:./dev.db`)
- **Testing**: Vitest & Supertest

---

## 🗄️ Database Architecture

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
  │     │     └── AnimalSale (N)
  │     └── Expense (N)
  │
  └── Notification (N)
```

---

## 🔑 Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Farmer** | `farmer@example.com` | `Farmer@123` |
| **Admin** | `admin@example.com` | `Admin@123` |

---

## 🚀 Quick Start & Installation

### Option A: Local Setup (SQLite)

1. **Environment Setup**:
   Copy `.env.example` in `backend/`:
   ```bash
   cp backend/.env.example backend/.env
   ```

2. **Backend Setup (SQLite DB Push & Seed)**:
   ```bash
   cd backend
   npm install
   npm run db:push
   npm run db:seed
   npm run dev
   ```

3. **Frontend Setup**:
   ```bash
   cd ../frontend
   npm install
   npm run dev
   ```

4. **Run Integration Tests**:
   ```bash
   cd backend
   npm test
   ```

### Option B: Docker Compose Setup

Run the entire stack with one command:

```bash
docker-compose up --build
```

Access the frontend app at `http://localhost:80`.

---

## 📑 API Endpoints Summary

### Authentication & User Profile
- `POST /api/auth/register` - Create new farmer/admin user
- `POST /api/auth/login` - Authenticate & receive Access Token + Refresh Cookie
- `POST /api/auth/refresh` - Refresh access token silently
- `POST /api/auth/logout` - Clear refresh token cookie
- `GET /api/auth/me` - Fetch current user profile

### Farms & Animals
- `GET/POST/PUT/DELETE /api/farms` - Farm CRUD operations
- `GET/POST/PUT/DELETE /api/animals` - Animal inventory & filtering (paginated)

### AI Decision Support & Insights
- `GET /api/ai/insights` - Actionable farm insights & watchlists
- `GET /api/ai/predict-milk/:animalId` - 7-day milk production forecast
- `GET /api/ai/health-risk/:animalId` - AI health risk estimation score

### Notifications
- `GET /api/notifications` - Retrieve smart alerts & unread badge count
- `PUT /api/notifications/:id/read` - Mark single notification as read
- `PUT /api/notifications/read-all` - Mark all notifications as read

---

## 🧠 AI-Powered Features

The system has been upgraded to a comprehensive Decision Support Platform. The AI capabilities include:
- **Milk & Profit Forecasting**: Predicts 7/14/30-day milk yield and financial revenue with confidence intervals.
- **Health Anomaly Detection**: Highlights significant deviations in historical production/feed consumption indicating potential illnesses.
- **Feed Optimization**: Recommends AI-calculated dry and green fodder rations based on animal weight and yields.
- **Farm Copilot Chatbot**: Natural language interface allowing farmers to ask dynamic questions regarding their farm data.
- **Recommendation Engine**: Generates automated CRITICAL/HIGH/MEDIUM/LOW priority alerts based on holistic farm performance.
- **What-If Simulator**: Run potential scenarios (e.g., +10% feed cost, -5% milk production) to calculate projected P&L without touching production data.

## 🏗️ Architecture & Tech Stack

## 📄 Documentation References
- [**`PROJECT_OVERVIEW.md`**](file:///c:/Users/student/Desktop/Arpitha/farm/PROJECT_OVERVIEW.md) — Comprehensive architecture breakdown and technical roadmap.

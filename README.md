# Dairy Farm Management System

A full-stack, production-style web application built to help dairy farmers and livestock managers track cattle, health records, immunizations, feed consumption, milk yields, breeding cycles, farm expenses, and commercial animal sales.

---

## 🌟 Features

- **Authentication & Role-Based Access**: Secure JWT authentication with bcrypt password hashing. Roles: `FARMER` and `ADMIN`.
- **Farm Operations Management**: Support for multiple farm locations per farmer with district, state, area tracking.
- **Cattle & Livestock Inventory**: Comprehensive cattle profiles (Cows & Buffaloes), tag search, breed/gender/status filters, age/weight sorting.
- **Animal Profile View**: Multi-tab interface displaying Overview, Medical Health History, Vaccinations, Feed Ration, Milk Yield Curves, Breeding & Sales information.
- **Clinical Health Monitoring**: Log diseases, symptoms, clinical diagnosis, veterinarian treatments, and dashboard warning alerts.
- **Immunization & Vaccination Tracking**: Monitor upcoming booster schedules and highlight overdue vaccinations with date-based filtering.
- **Feed & Ration Management**: Log fodder types (Green fodder, dry fodder, concentrates, silage), quantities, and daily/monthly cost aggregates.
- **Milk Production Management**: Automatic `totalLiters = morningLiters + eveningLiters` calculation with yield trend visualization.
- **Breeding & Gestation Tracking**: Record Artificial Insemination (AI) and natural breeding, track pregnancy confirmation, and predict expected delivery dates.
- **Expense & Commercial Sales Tracking**: Track farm expenditure across 10 categories. Record animal sales with automatic status update to `SOLD`.
- **Interactive Analytics Dashboard**: Powered by Recharts with 6 dynamic visualizations (Milk trend line, Livestock species pie/donut, Breeds bar chart, Expenses bar, Feed consumption, Top producing animals).
- **Reports & Data Export**: Filter operational data across custom timeframes (Daily, Weekly, Monthly, Yearly) with instant **CSV Export** and **PDF Report Generation**.

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: React 18 with TypeScript & Vite
- **Styling**: Tailwind CSS with custom glassmorphic theme & agricultural color palette
- **Routing**: React Router v6
- **Data Fetching & API**: Axios with central request/response interceptors
- **Visualizations**: Recharts
- **Icons**: Lucide React
- **Document Export**: jsPDF & jsPDF-AutoTable

### Backend
- **Runtime**: Node.js & Express.js with TypeScript
- **Architecture**: REST API architecture
- **Security**: JWT authentication, bcryptjs, CORS, Zod request validation
- **Database ORM**: Prisma ORM with PostgreSQL database

---

## 🗄️ Database Schema & Architecture

```text
User
 │
 └── Farms
      │
      ├── Animals
      │    ├── HealthRecords
      │    ├── Vaccinations
      │    ├── FeedRecords
      │    ├── MilkProduction
      │    ├── BreedingRecords
      │    └── AnimalSales
      │
      └── Expenses
```

---

## 📊 Dataset & Reference Data Sources

The repository includes a seed dataset inside `dataset/` containing ~100 animals, ~300 vaccinations, ~250 health records, ~1000 feed entries, ~1500 milk production records, ~150 breeding cycles, ~500 expenses, and ~50 sales.

### Real Agricultural Reference Data Sources
- **FAOSTAT (Food and Agriculture Organization)**: [https://www.fao.org/faostat/en/#data](https://www.fao.org/faostat/en/#data)
- **Government of India Open Data**: [https://www.data.gov.in/](https://www.data.gov.in/)
- **Kaggle Agricultural Datasets**: [https://www.kaggle.com/datasets](https://www.kaggle.com/datasets)

---

## 🔑 Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Farmer** | `farmer@example.com` | `Farmer@123` |
| **Admin** | `admin@example.com` | `Admin@123` |

---

## 🚀 Installation & Quick Start

### 1. Prerequisites
- **Node.js**: v18+ installed
- **PostgreSQL**: PostgreSQL service running on `localhost:5432`

### 2. Backend Setup & Database Seeding

```bash
cd backend

# Install dependencies
npm install

# Run Prisma Database Migrations
npm run db:migrate

# Seed Database with CSV Dataset (~4,000+ entries)
npm run db:seed

# Start Express Backend API Server (Port 5000)
npm run dev
```

### 3. Frontend Setup

```bash
cd ../frontend

# Install dependencies
npm install

# Start Vite Development Server (Port 5173)
npm run dev
```

Open your browser at `http://localhost:5173` and log in with `farmer@example.com` / `Farmer@123`.

---

## 📑 API Endpoints Summary

### Authentication
- `POST /api/auth/register` - Create new user
- `POST /api/auth/login` - Authenticate & get JWT token
- `GET /api/auth/me` - Fetch current user profile

### Farms & Animals
- `GET/POST/PUT/DELETE /api/farms` - Farm CRUD operations
- `GET/POST/PUT/DELETE /api/animals` - Animal inventory & filtering

### Operations & Records
- `GET/POST/PUT/DELETE /api/animals/:animalId/health` - Medical health records
- `GET/POST/PUT/DELETE /api/animals/:animalId/vaccinations` - Immunization records
- `GET/POST/PUT/DELETE /api/animals/:animalId/feed` - Feed ration logs
- `GET/POST/PUT/DELETE /api/animals/:animalId/milk` - Morning/Evening milk yields
- `GET/POST/PUT/DELETE /api/animals/:animalId/breeding` - Gestation records
- `GET/POST/PUT/DELETE /api/expenses` - Farm expenditures
- `GET/POST /api/sales` - Commercial animal sales

### Dashboard & Analytics
- `GET /api/dashboard/summary` - Aggregate metrics & health alerts
- `GET /api/dashboard/milk-production` - Daily milk yield trend line
- `GET /api/dashboard/expenses` - Category expenditure breakdown
- `GET /api/dashboard/feed-consumption` - Ration utilization by feed type
- `GET /api/dashboard/top-animals` - Top 10 milk producers
- `GET /api/dashboard/breeds` - Livestock breed distribution

---

## 📸 Screenshots

*(Dashboard, Animal Profile, Recharts Visualizations, and Reports Export preview)*

---

## 🔮 Future Improvements
- IoT Smart Collar integration for automated temperature & rumination tracking
- SMS / WhatsApp alerts for overdue vaccinations and expected delivery dates
- AI milk yield prediction based on feed intake and lactation cycle

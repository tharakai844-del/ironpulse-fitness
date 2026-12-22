# IronPulse Fitness — Full-Stack Gym Management System

A complete, production-structured Gym Management System built with **React (Vite)**, **Tailwind CSS**, **Node.js**, **Express.js**, **PostgreSQL**, and **Prisma ORM**.

## Features

- **Public Website**: Home, About Us, Membership Plans, Trainers, Fitness Classes, Facilities, Gallery, Testimonials, FAQ, Contact Us (with Membership Inquiry & Gym Tour requests), Login, and Registration.
- **Role-Based Access Control (RBAC)**:
  - **Admin Portal**: KPI dashboard with Recharts analytics, member management, staff & trainer management, financial management (payments, expenses, PDF/CSV reports), equipment & maintenance tracking, inquiries & content management.
  - **Receptionist Portal**: Member search, QR & manual check-in/check-out, daily attendance, payment recording.
  - **Trainer Portal**: Assigned members, workout plans, appointments, internal messages.
  - **Member Portal**: Digital membership card with HMAC-signed QR code, workout plans, weight progress chart, class bookings, payment history, notifications.
- **Security**: `bcryptjs` password hashing, JWT authentication, Helmet headers, CORS restriction, rate limiting, Zod input validation, server-side role enforcement, and audit logging.

---

## PostgreSQL Setup (Windows)

PostgreSQL is required as the database. If not already installed:

1. Download **PostgreSQL 16+** from [postgresql.org/download/windows](https://www.postgresql.org/download/windows/).
2. Run the installer, set a password for the `postgres` user, and keep the default port `5432`.
3. Open **pgAdmin 4** or **SQL Shell (psql)** and create the database:
   ```sql
   CREATE DATABASE ironpulse_db;
   ```

---

## Local Installation & Run Commands (Windows)

1. **Install dependencies** (root, server, and client):
   ```powershell
   npm install
   npm --prefix server install
   npm --prefix client install
   ```

2. **Configure environment variables**:
   ```powershell
   Copy-Item server\.env.example server\.env
   Copy-Item client\.env.example client\.env
   ```
   Update `DATABASE_URL` in `server\.env` with your PostgreSQL password.

3. **Run Prisma migrations and seed demo data**:
   ```powershell
   npm --prefix server run prisma:generate
   npm --prefix server run prisma:migrate
   npm --prefix server run prisma:seed
   ```

4. **Start the application** (Backend on `http://localhost:5000`, Frontend on `http://localhost:5173`):
   ```powershell
   npm run dev
   ```

5. **Run automated tests & production build**:
   ```powershell
   npm --prefix server test
   npm --prefix client run build
   ```

---

## Demo Accounts (Development Only)

All demo accounts use the password: **`Demo@2026`**

| Role | Email |
| :--- | :--- |
| **Admin** | `admin@ironpulse.fit` |
| **Receptionist** | `reception1@ironpulse.fit` |
| **Trainer** | `trainer1@ironpulse.fit` |
| **Member** | `member1@ironpulse.fit` |

---

## Development Team

- **Imesh Tharaka** ([`tharakai844-del`](https://github.com/tharakai844-del)) — *Repository Owner*
  - Initial full-stack architecture, PostgreSQL/Prisma schema & seed data, REST APIs, RBAC, QR attendance, PDF/CSV financial reporting, and 4 role-based portals.
- **Samadhi W C M T P** ([`Thasu11-hue`](https://github.com/Thasu11-hue)) — *Collaborator*
  - Frontend form & navigation accessibility improvements (`AuthPages.jsx`, `Navbar.jsx`) and DB-backed inquiry integration tests (`api.test.js`) via PR #1.

### Collaborative Development Plan
1. **Branching**: `main` is protected for verified releases. Both contributors work on feature branches (e.g., `feat/admin-analytics`, `feat/member-workouts`).
2. **Pull Requests**: All changes are merged via Pull Requests with at least one peer review from the other collaborator.
3. **Commit Attribution**: Both contributors commit using their own local Git author config (`git config user.name` / `user.email`) so GitHub accurately tracks genuine contributions.

---

## Architecture & Database ER Diagram

```mermaid
erDiagram
  User ||--o| Member : has
  User ||--o| Staff : has
  User ||--o| Trainer : has
  Trainer ||--o{ Member : coaches
  Member ||--o{ MembershipSubscription : holds
  MembershipPlan ||--o{ MembershipSubscription : defines
  Member ||--o{ Payment : makes
  Member ||--o{ Attendance : logs
  Trainer ||--o{ WorkoutPlan : creates
  Member ||--o{ WorkoutPlan : follows
  Trainer ||--o{ FitnessClass : leads
  Member ||--o{ ClassBooking : books
  FitnessClass ||--o{ ClassBooking : has
  Equipment ||--o{ EquipmentMaintenance : tracks
```

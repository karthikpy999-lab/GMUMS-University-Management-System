# GM University Management System (GMUMS)

GMUMS is a full-stack university management system for students, faculty, and administrators.

## Project Architecture

- **Frontend**: React + Vite + Tailwind CSS at `http://localhost:5173`
- **Backend**: Java 21 + Spring Boot 3.3.5 at `http://localhost:8080`
- **Database**: MySQL 8.0

The frontend communicates with the backend through REST APIs using JSON. If the backend is unavailable, portal pages fall back to bundled demo data so the UI remains usable.

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React, Vite, Tailwind CSS, React Router, Lucide React, Framer Motion |
| Backend | Java 21, Spring Boot 3.3.5, Spring Web, Spring Data JPA, Bean Validation |
| Security | Spring Security, stateless JWT with JJWT |
| Database | MySQL 8.0 |
| Testing | Spring Boot Test, MockMvc, H2 test profile |
| Build | npm, Maven 3.9+ |

## Implemented Features

- **Authentication**: JWT login, role-based access, password hashing, demo account seeding.
- **Admin Portal**: Dashboard, departments, faculty, students, courses, timetable, announcements, events, reports, academic records, accounts, settings.
- **Faculty Portal**: Dashboard, classes, students, timetable, attendance, assignments, marks, announcements, profile, settings.
- **Student Portal**: Dashboard, courses, timetable, attendance, assignments, examinations, results, announcements, events, resources, ID card, profile, settings.
- **Shared UI**: GMU-branded palette, responsive layouts, data tables with search/filter/sort/pagination, toasts, modals, charts, downloadable CSV/text files.
- **Backend Modules**: Auth, health, departments, faculty, students, courses, enrollments, timetable, attendance, assignments, submissions, examinations, results, announcements, events, notifications, summary reports.
- **Database**: MySQL schema initialization and seed data in `backend/src/main/resources/schema.sql`.

## Prerequisites

- Node.js 20+ and npm
- Java JDK 21
- Maven 3.9+
- MySQL 8.0
- Git

## Setup

### 1. Database

Start the MySQL 8.0 service. The backend connects to the existing `gmums` database; the JDBC URL creates it only if it is absent and never drops or recreates it. Do not reset existing databases or tables, including `manager`.

The application initializes missing tables and seed rows from `backend/src/main/resources/schema.sql` on startup.

### 2. Backend environment variables

Copy `backend/.env.example` values into your shell or IDE run configuration. Spring Boot does not load `.env` files automatically.

| Variable | Default | Description |
|----------|---------|-------------|
| `DB_URL` | `jdbc:mysql://localhost:3306/gmums?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC` | MySQL JDBC URL |
| `DB_USERNAME` | `root` | MySQL username |
| `DB_PASSWORD` | required (environment only) | MySQL password; set in the shell/IDE, never in a file |
| `JWT_SECRET` | required (environment only) | JWT signing secret; at least 32 bytes, no default |
| `JWT_EXPIRATION_MS` | `86400000` | Token lifetime |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Allowed frontend origin |
| `SERVER_PORT` | `8080` | Backend port |

Use `DB_PASSWORD` only; do not also set `SPRING_DATASOURCE_PASSWORD`. In PowerShell, set it securely in the current session:

```powershell
Start-Service -Name MySQL80
$secret = Read-Host 'DB_PASSWORD' -AsSecureString
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', $secret).Password
```

`JWT_SECRET` is also required and has no default. Generate a random value of at least 32 bytes in the same session:

```powershell
$bytes = New-Object byte[] 48
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
```

Run the backend from the same session:

```powershell
cd "GM University Management System\backend"
mvn spring-boot:run
```

The API will be available at `http://localhost:8080/api`.

### 3. Frontend environment variables

Copy `frontend/.env.example` to `frontend/.env` if you need to override defaults.

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `/api` | Browser-facing API base URL |
| `VITE_API_TARGET` | `http://localhost:8080` | Vite dev proxy target |

Run the frontend:

```bash
cd "GM University Management System/frontend"
npm install
npm run dev
```

The app will be available at `http://localhost:5173`.

## Demo Accounts

| Role | Identifier | Password |
|------|-----------|----------|
| Student | `GMU21CS001` | `student123` |
| Faculty | `EMP-2018-0042` | `faculty123` |
| Admin | `admin@gmu.edu` | `admin123` |

The frontend maps the student USN and faculty employee ID to their seeded email addresses before calling `/api/auth/login`.

## API Overview

All responses except `/api/health` use the envelope:

```json
{
  "success": true,
  "message": "OK",
  "data": {},
  "timestamp": "2026-01-01T00:00:00"
}
```

Main endpoints:

- `/api/auth/login`, `/api/auth/me`, `/api/auth/logout`
- `/api/health`
- `/api/departments`, `/api/faculty`, `/api/students`, `/api/courses`, `/api/enrollments`
- `/api/timetable`, `/api/attendance`, `/api/assignments`, `/api/submissions`
- `/api/examinations`, `/api/results`
- `/api/announcements`, `/api/announcements/active`
- `/api/events`, `/api/events/upcoming`
- `/api/notifications`, `/api/notifications/mine`
- `/api/reports/summary`

Reads require a valid JWT. Writes are additionally restricted by role using method security.

Notification endpoints are private to the authenticated user. Administrators use the same endpoints and do not get cross-user notification access; a notification owned by another user returns `404` for read, update, and delete.

Creating a student or faculty record through the admin UI requires an initial password and provisions a linked user account. The initial password is not returned by the API or written to logs.

## Verification

Backend:

```powershell
cd "GM University Management System\backend"
mvn test
mvn -DskipTests package
```

Frontend:

```bash
cd "GM University Management System/frontend"
npm run build
```

All three commands must succeed before delivery.

## Notes

- Never commit real passwords or JWT secrets, and never write them to documentation or logs.
- `DB_PASSWORD` has no fallback; the backend fails fast if it is not set in the environment.
- `JWT_SECRET` has no fallback; the backend fails fast if it is missing or shorter than 32 bytes.
- The schema script is idempotent and uses `CREATE TABLE IF NOT EXISTS` plus `INSERT IGNORE`.
- Backend tests use an in-memory H2 database with `application-test.properties` and do not require MySQL.

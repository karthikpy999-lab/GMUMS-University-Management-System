# Project Structure

This document explains the purpose of each main folder in the GMUMS project.

## Top-Level Folders

| Folder | Purpose |
|--------|---------|
| `frontend/` | Client-side application (React.js + Vite + Tailwind CSS) |
| `backend/` | Server-side application (Java 21 + Spring Boot + Maven) |
| `database/` | Database migrations, seed files, schemas, and backups |
| `documentation/` | Requirements, design docs, architecture, API docs, reports |
| `testing/` | Frontend, backend, and integration tests plus test reports |
| `deployment/` | Development, production, and configuration deployment files |
| `scripts/` | Utility and automation scripts |

## frontend/

- `public/` — Static assets (images, icons, logos, fonts, favicon)
- `src/assets/` — Local asset files (images, styles)
- `src/components/` — Reusable UI components
  - `common/` — Common shared components
  - `layout/` — Sidebar, TopNav, MobileSidebar
  - `forms/` — Form components (Input, Button)
  - `tables/` — DataTable component
  - `charts/` — Chart components
  - `ui/` — Base UI components (Button, Card, Badge, Avatar, Modal, Toast, StatCard, ToastContainer)
- `src/context/` — React context providers (AuthContext, ToastContext)
- `src/data/` — Mock data (mockData.js)
- `src/hooks/` — Custom React hooks
- `src/layouts/` — Page layout wrappers (PortalLayout)
- `src/pages/` — Application pages
  - `auth/` — Authentication pages (Login)
  - `welcome/` — Welcome page
  - `student/` — Student portal (Dashboard, Timetable, Attendance, Courses, Assignments, Examinations, Results, Announcements, Events, Resources, ID, Profile, Settings)
  - `faculty/` — Faculty portal (Dashboard, Classes, Timetable, Attendance, Assignments, Marks, Students, Announcements, Profile, Settings)
   - `admin/` — Admin portal (Dashboard, Profile, Students, Faculty, Departments, Courses, Academic, Timetable, Requests, Announcements, Events, Accounts, Reports, Settings)
- `src/routes/` — Route definitions (AppRoutes)
- `src/services/` — API service layers
- `src/utils/` — Utility functions
- `src/styles/` — Global and component styles
- `src/App.jsx` — Root application component
- `src/main.jsx` — Application entry point
- `index.html` — HTML entry point
- `vite.config.js` — Vite configuration
- `tailwind.config.js` — Tailwind CSS configuration
- `postcss.config.js` — PostCSS configuration
- `package.json` — Dependencies and scripts
- `README.md` — Frontend-specific documentation

## backend/

- `src/main/java/com/gmu/university/` — Java source code
  - `GmuUniversityApplication.java` — Spring Boot entry point
  - `config/` — Configuration classes (CORS, etc.)
  - `controller/` — REST controllers
  - `service/` — Business logic services
  - `repository/` — Spring Data JPA repositories
  - `entity/` — JPA entities
  - `dto/` — Data transfer objects
  - `exception/` — Custom exception classes
- `src/main/resources/application.properties` — Application configuration
- `src/test/` — Test source code
- `pom.xml` — Maven build configuration
- `README.md` — Backend-specific documentation

## database/

- `migrations/` — Database migration files
- `seeds/` — Seed data for development and testing
- `schemas/` — Database schema definitions
- `backups/` — Database backup files
- `README.md` — Database documentation

## documentation/

- `requirements/` — Functional and non-functional requirements
- `ui-ux-design/` — UI/UX wireframes and design specifications
- `architecture/` — System architecture diagrams and docs
- `api-documentation/` — API endpoint documentation
- `project-reports/` — Project status and milestone reports

## testing/

- `frontend-tests/` — Frontend unit and component tests
- `backend-tests/` — Backend unit and API tests
- `integration-tests/` — End-to-end and integration tests
- `test-reports/` — Test execution reports

## deployment/

- `development/` — Development environment deployment config
- `production/` — Production environment deployment config
- `configuration/` — Shared deployment configuration files

## scripts/

- Automation and utility scripts for the project

## Root Files

- `.gitignore` — Git ignore rules for build artifacts, dependencies, and environment files
- `README.md` — Project overview and getting started guide
- `PROJECT_STRUCTURE.md` — This file
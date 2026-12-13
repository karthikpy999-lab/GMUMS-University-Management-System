# Frontend

Client-side application for the GM University Management System.

## Technology Stack

- **React.js** 18.x — UI library
- **Vite** 8.x — Build tool and dev server
- **JavaScript** (ES modules) — Programming language
- **Tailwind CSS** 3.x — Utility-first CSS framework
- **Lucide React** — Icon library
- **Framer Motion** 11.x — Animation library
- **React Router DOM** — Client-side routing

## Structure

```
frontend/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── common/
│   │   ├── layout/          # Sidebar, TopNav, MobileSidebar
│   │   ├── forms/           # Input, Button, etc.
│   │   ├── tables/          # DataTable
│   │   ├── charts/          # Chart components
│   │   └── ui/              # Base UI components (Button, Card, Badge, Avatar, Modal, Toast, StatCard)
│   ├── context/             # AuthContext, ToastContext
│   ├── data/                # mockData.js
│   ├── hooks/
│   ├── layouts/             # PortalLayout
│   ├── pages/
│   │   ├── auth/            # Login
│   │   ├── welcome/         # Welcome
│   │   ├── student/         # Dashboard, Timetable, Attendance, Courses, Assignments, Examinations, Results, Announcements, Events, Resources, ID, Profile, Settings
│   │   ├── faculty/         # Dashboard, Classes, Timetable, Attendance, Assignments, Marks, Students, Announcements, Profile, Settings
│   │   └── admin/           # Dashboard, Profile, Students, Faculty, Departments, Courses, Academic, Timetable, Requests, Announcements, Events, Accounts, Reports, Settings
│   ├── routes/              # AppRoutes
│   ├── services/
│   ├── utils/
│   ├── styles/
│   ├── App.jsx
│   └── main.jsx
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
└── README.md
```

## Getting Started

### Prerequisites

- Node.js (v20+)
- npm

### Installation

```bash
cd "GM University Management System/frontend"
npm install
```

### Development

```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`.

### Contact Administration

The login page opens an animated Contact Administration card. Verified official contact details were not available in the project, so the card uses clearly marked placeholders until these environment variables are supplied:

| Variable | Description |
|----------|-------------|
| `VITE_GMU_CONTACT_EMAIL` | Official university email address |
| `VITE_GMU_CONTACT_PHONE` | Official university contact/mobile number |

Leave both values empty in `.env` until the official details are confirmed.

### Production Build

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

## Mock Login Credentials

| Role | Identifier | Password | Identifier Type |
|------|------------|----------|-----------------|
| Student | GMU21CS001 | student123 | USN |
| Faculty | EMP-2018-0042 | faculty123 | Employee ID |
| Admin | admin@gmu.edu | admin123 | Admin Email |

The common login also accepts `alice.johnson@gmu.edu` for the student demo and `dr.sarah.chen@gmu.edu` for the faculty demo.

## Available Pages and Features

### Common
- **Login**: Role-based authentication with automatic role detection and burgundy/ivory university styling; the official logo appears only in the authenticated header
- **Welcome**: Personalized welcome page before dashboard access
- **Toasts**: Global feedback for portal actions across all portals
- **Charts**: Accessible CSS bar and SVG pie charts backed by live analytics data
- **Live refresh**: Analytics, attendance, and feedback views poll the Spring Boot API automatically

### Student Portal
- Dashboard (Overview, Timetable, Attendance, Announcements)
- My Timetable (Weekly schedule)
- Attendance (Subject-wise, threshold warnings)
- My Courses (Course cards with details)
- Assignments (Status tracking)
- Examinations (Schedule and results)
- Results (Marks and grades)
- Announcements (University and department)
- Campus Events (Upcoming events)
- Campus Resources (Library, IT, Career services)
- Student ID (Digital ID card)
- Profile (Editable information)
- Settings (Notifications, appearance, language)
- Feedback (Submit feedback and review personal submissions)

### Faculty Portal
- Dashboard (Overview, classes, pending evaluations)
- My Classes (Assigned courses)
- Timetable (Weekly teaching schedule)
- Attendance Management (Mark student attendance)
- Assignments (Create and manage)
- Marks Management (Enter student marks)
- Students (Student directory)
- Announcements (Course announcements)
- Profile and Settings
- Feedback (Submit feedback and review anonymized trends)

### Admin Portal
- Dashboard (University overview, statistics)
- Profile (Administrator account details)
- Student Management (Directory, search, filters)
- Faculty Management (Directory, assignments)
- Department Management (Department list)
- Course Management (Course catalog)
- Academic Management (Academic year, semesters)
- Timetable Management (Class schedules)
- Requests & Approvals (Pending approvals)
- Announcements (Create and manage)
- Events Management (Campus events)
- Admin Accounts (Administrator accounts and roles)
- Reports & Analytics (Live statistics and charts)
- Feedback Management (Review, filter, and respond to submissions)
- Settings (System configuration)

## Design System

- Premium university interface with Apple-like interaction polish
- Nothing-inspired minimalism and typography
- Modern SaaS dashboard layouts
- Consistent color system (Indigo primary)
- Responsive layouts for desktop, tablet, and mobile
- Smooth transitions and subtle animations (Framer Motion)
- Accessible contrast and focus states

## Known Limitations

- Some management pages still use `src/data/mockData.js` as an offline fallback when the API is unavailable.
- Local browser settings remain stored in `localStorage`.
- Anonymous feedback intentionally does not retain submitter identity.
- The official contact email and phone number remain environment-driven placeholders until verified values are supplied.

## Live API Notes

- The API client accepts both `/students` and `/api/students` path styles and normalizes them against `VITE_API_URL`.
- Analytics endpoints: `/api/student/analytics`, `/api/faculty/analytics`, and `/api/admin/analytics`.
- Feedback endpoints: `/api/feedback`, `/api/feedback/mine`, `/api/faculty/feedback/summary`, and `/api/admin/feedback`.
- Attendance warning threshold and refresh interval are returned by the backend analytics payload.

## Verification

- `npm run build` succeeds with Vite 8.x.
- `npm run dev` serves the app successfully on the configured local port.
- Backend API tests cover role scoping, anonymous feedback privacy, and real-record analytics.
- Build warnings about plugin deprecation and chunk size are non-blocking.

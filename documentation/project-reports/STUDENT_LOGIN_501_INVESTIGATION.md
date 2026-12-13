# Student Login 501 Investigation

**Project:** GM University Management System (GMUMS)  
**Root:** `C:\Users\HP\GM University Management System`  
**Date:** 2026-12-06  
**Mode:** Inspection-only (no source/schema/data changes)

## Observed symptom

After student login, UI shows: `Request failed with status 501`.

## Investigation scope (completed)

- Traced frontend login -> welcome redirect -> student dashboard load flow.
- Traced frontend API client, dashboard data hook, Vite proxy config.
- Traced backend auth/analytics controllers, security config, global exception handler.
- Checked backend source for intentional 501 / `NOT_IMPLEMENTED` (none found).
- Checked running port 8080 process and probed endpoints.

## Student login/dashboard loading flow (evidence)

1. Login form submits identifier/password (`frontend/src/pages/auth/Login.jsx:29-47`) -> `useAuth().login()`.
2. Auth context posts to backend login endpoint (`frontend/src/context/AuthContext.jsx:59-74`): `api.post('/auth/login', { identifier, password })`.
3. On success, token+user stored in localStorage and welcome shown (`frontend/src/context/AuthContext.jsx:76-86`).
4. Router sends authenticated user to `/welcome` (`frontend/src/routes/AppRoutes.jsx:80-88,140-147`). Welcome auto-redirects to role dashboard after 4s (`frontend/src/pages/welcome/Welcome.jsx:67-75`).
5. Student dashboard mounts and immediately requests analytics (`frontend/src/pages/student/Dashboard.jsx:31-34`): `useLiveApiData('/student/analytics', ...)`.
6. `useLiveApiData` polls refresh every 30s in live mode (`frontend/src/api/useLiveApiData.js:5-16`); `useApiData` calls `api.get(path)` and on non-OK throws `Request failed with status ${response.status}` when no message (`frontend/src/api/useApiData.js:53-83`; `frontend/src/api/client.js:50-52`).
7. Frontend API client resolves `/student/analytics` to `/api/student/analytics` against base `/api` (`frontend/src/api/client.js:1-12,57-65`).
8. Vite dev proxy forwards `/api` to `http://localhost:8080` (`frontend/vite.config.js:12-27`, `.env.example` has no `.env`).

## Exact failing request (evidence)

- **HTTP method/path observed from code:** `GET /api/student/analytics` (dashboard initial load + 30s poll).
- **Frontend caller:** `frontend/src/pages/student/Dashboard.jsx:33` (`useLiveApiData('/student/analytics', ...)`).
- **Error surface:** `frontend/src/api/client.js:51` throws `Request failed with status ${response.status}` (matches reported message format).

I could not capture a live browser network HAR (inspection-only), but the 501 was reproduced against the actual process listening on port 8080:

- `netstat` showed port 8080 LISTENING by PID 23084.
- PID 23084 process: `python.exe` (`C:\Users\HP\AppData\Local\Programs\Python\Python311\python.exe -m http.server 8080`) serving the AIPQC project directory (from prior session context).
- Probe: `POST http://localhost:8080/api/auth/login` (JSON body) -> **HTTP 501**, body: `Error code: 501`, `Message: Unsupported method ('POST')`.
- Probe: `GET http://localhost:8080/api/health` -> **404** (static server "File not found").
- Probe: `GET http://localhost:8080/api/student/analytics` -> **404** from same static server.

This confirms the service on 8080 is not the Spring Boot backend and cannot handle GMUMS API methods.

## Backend endpoint status (exists, not 501)

- Backend controller exists: `backend/src/main/java/com/gmu/university/controller/AnalyticsController.java:23-30` maps `GET /api/student/analytics` with `@PreAuthorize("hasAnyRole('STUDENT','FACULTY','ADMIN')")` and returns `analyticsService.studentAnalytics(...)`.
- Service exists: `backend/src/main/java/com/gmu/university/service/AnalyticsService.java:100-149` implements `studentAnalytics` (resolves current student by authenticated email, returns dashboard metrics).
- Security config permits `/api/auth/**` and protects other APIs as authenticated/role-gated (`backend/src/main/java/com/gmu/university/config/SecurityConfig.java:58-76`); stateless JWT filter is installed.
- Global exception handler has no 501 mapping (`backend/src/main/java/com/gmu/university/exception/GlobalExceptionHandler.java` handles 400/401/403/404/409/500).
- No backend source contains `NOT_IMPLEMENTED`/HTTP 501 (`rg`/Select-String search across `backend/src/main/java` returned no matches).

## Identity / profile check (not root cause)

- Live DB (`gmums`, read-only): users include `alice.johnson@gmu.edu` STUDENT (enabled) and `GMU2023001` student profile row exists; both student/faculty seeded profiles have `user_id=NULL` but login resolution supports USN/employeeId/email by email lookup (`AuthService.resolveEmail`).
- Student analytics service resolves own profile by authenticated email (`AnalyticsService.resolveStudent` -> `studentRepository.findByEmailIgnoreCase`). For seeded Alice this mapping is valid.
- Therefore missing profile / wrong identity mapping is not indicated by code+DB evidence for the seeded student.

## Root cause (evidence-supported)

**The GMUMS Spring Boot backend is not the process serving port 8080.** A Python `http.server` (PID 23084) is listening on 8080. The React frontend (or its `/api` proxy target) reaches that Python server. Python's simple HTTP server returns **501 Unsupported method** for POST (reproduced on `/api/auth/login`) and 404 for unknown GET paths. The reported `501` occurs when the dashboard (or another API call) hits this wrong server.

Important nuance: with the current code, a successful real student login requires a real backend JWT response; a Python server cannot produce that. The most plausible user-visible sequence is: an old GMUMS JWT/user remained in localStorage from a previous real backend session, so the SPA considered the user authenticated and redirected to Welcome/Dashboard; dashboard then called `/api/student/analytics` against the wrong server and surfaced 501. (Also possible: environment/proxy differences.) The failing component is the wrong server on port 8080, not GMUMS endpoint implementation.

## Recommended minimal fix (no code change applied)

1. Stop the Python process on port 8080 (PID 23084, after confirming it's the AIPQC static server).
2. Start GMUMS backend with required env vars (`DB_PASSWORD`, `JWT_SECRET`) from `backend`:
   - `mvn spring-boot:run` (or run packaged jar) with env set.
3. Keep frontend proxy/default `VITE_API_TARGET=http://localhost:8080` and `VITE_API_URL=/api`.
4. Clear stale `gmu.auth.token`/`gmu.auth.user` in browser localStorage if present, then log in again.

No GMUMS source/security weakening required.

## Files that would need modification (if product fix desired)

No backend/frontend source change required for the root cause. Optional hardening only (needs approval):
- `frontend/src/api/client.js` - detect obvious wrong-server HTML/501 responses and force logout/clear stale session.
- `frontend/src/context/AuthContext.jsx` - validate session via `/api/auth/me` on startup.
- `README.md` / runbook - warn that port 8080 must be GMUMS backend.

## Tests/checks to verify fix

- Manual: with backend running on 8080, `GET /api/health` returns 200 JSON; `POST /api/auth/login` for seeded student returns 200 with token.
- Manual: student login (`GMU2023001` / known password) reaches `/student` dashboard; Network shows `GET /api/student/analytics` 200 (not 501).
- Manual: confirm no Python static server occupies 8080 before starting backend.
- Automated (existing): `cd backend; mvn -o test` and `cd frontend; npm test` (already passing).

## Safety

No source code, schema, or database data was modified. No credentials reset. No secrets exposed.

# GMUMS Backend Repair — Baseline Audit

**Date:** 2026-12-11  
**Scope:** `backend/` (Spring Boot 3.3.5, Java 21, Maven)  
**Workspace:** `C:\Users\HP\GM University Management System`

## 1. Safety / audit notes
- No database records were modified, deleted, dropped, or truncated.
- No secrets (passwords, JWT secret, DB credentials) were printed or recorded.
- No production config was changed to bypass security.
- Backups were created before modifying any existing source/test file.

## 2. Backend structure (inspected)
- `backend/pom.xml` present (Spring Boot 3.3.5, `java.version=21`).
- `backend/src/main/java/com/gmu/university/` contains config, controller, dto, entity, exception, repository, security, service, and application entry classes.
- `backend/src/test/java/com/gmu/university/` contains 10 test classes.
- `backend/src/main/resources/` contains `application.properties` and `schema.sql`.
- `backend/src/test/resources/` contains `application-test.properties`.
- Existing `backend/target/` and `backend/backups/` directories were present (not modified as part of repair).

## 3. Baseline test inventory (source scan)
Test classes / `@Test` methods (static count):

| Test class | @Test methods |
|---|---:|
| `AcademicApiTest.java` | 3 |
| `AccountProvisioningTest.java` | 4 |
| `AnalyticsApiTest.java` | 4 |
| `AttendanceApiTest.java` | 11 |
| `AuthApiTest.java` | 4 |
| `AuthIdentifierTest.java` | 5 |
| `FeedbackApiTest.java` | 3 |
| `NotificationOwnershipTest.java` | 2 |
| `SubmissionApiTest.java` | 8 |
| `JwtServiceTest.java` | 5 |
| **Total** | **49** |

## 4. UTF-8 BOM scan (all `*.java` under `src/main/java` and `src/test/java`)
Scan method: byte-level check for leading `EF BB BF`.

**Files with BOM (1):**
- `backend/src/test/java/com/gmu/university/controller/SubmissionApiTest.java`

**Previously affected main-source files (verified clean, no BOM):**
- `src/main/java/com/gmu/university/config/FeedbackSchemaPatchRunner.java` — no BOM
- `src/main/java/com/gmu/university/dto/FeedbackDtos.java` — no BOM
- `src/main/java/com/gmu/university/entity/Feedback.java` — no BOM
- `src/main/java/com/gmu/university/entity/FeedbackCampaign.java` — no BOM
- `src/main/java/com/gmu/university/repository/FeedbackCampaignRepository.java` — no BOM

No other Java files contained a leading UTF-8 BOM.

## 5. CampusService.java inspection (submission listing)
- File: `src/main/java/com/gmu/university/service/CampusService.java`
- Method inspected: `listSubmissions(String email, Long assignmentId, Long studentId)` (around lines 501-532).
- Observed state: the lambda-capture issue was already addressed in source by using an effectively final variable:
  - `final Long effectiveStudentId = studentId;` (line 521)
  - lambda filter uses `effectiveStudentId` (line 525)
- Authorization/scope filters remained in place (student self-access restriction, faculty assignment-ownership scope, `canViewSubmission` check, assignment/student filters, sorting).

## 6. Baseline build failure (`mvn clean test`)
Command (backend dir): `mvn clean test`

Result: **BUILD FAILURE** (compile/test-compile phase)

Failure summary:
- `maven-compiler-plugin:3.13.0:testCompile` failed.
- 37 compile errors, all in `SubmissionApiTest.java`.
- Root cause: illegal UTF-8 BOM character at file start (`\uFEFF`) causing `class, interface, enum, or record expected` cascading errors.

Evidence (key lines):
- `[ERROR] .../SubmissionApiTest.java:[1,1] illegal character: '\ufeff'`
- `[ERROR] .../SubmissionApiTest.java:[1,10] class, interface, enum, or record expected`
- `BUILD FAILURE` / `Total time: 13.347 s`

## 7. Backup created (before modification)
- Backup directory: `backend/backups/backend-repair-20261211-104926/`
- Backup file: `backend/backups/backend-repair-20261211-104926/SubmissionApiTest.java.bak` (original BOM-containing file)

## 8. Planned repair
1. Remove leading BOM from `SubmissionApiTest.java` only (byte-level, preserve content/encoding).
2. Re-run `mvn clean test`.
3. If further compilation/test issues appear, diagnose and apply smallest safe fix.
4. Run `mvn package` on success and confirm JAR.
5. Produce final report.

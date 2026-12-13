# Backend

Server-side application for the GM University Management System.

## Technology Stack

- **Java** 21 LTS — Programming language
- **Spring Boot** 3.3.x — Application framework
- **Maven** — Build tool
- **Spring Web** — REST API support
- **Spring Data JPA** — Data access layer
- **Hibernate** — ORM provider
- **Spring Boot Validation** — Request validation
- **MySQL Connector/J** — Database connectivity
- **Spring Boot DevTools** — Development hot-reload

## Structure

```
backend/
├── src/
│   ├── main/
│   │   ├── java/com/gmu/university/
│   │   │   ├── GmuUniversityApplication.java
│   │   │   ├── config/
│   │   │   ├── controller/
│   │   │   ├── service/
│   │   │   ├── repository/
│   │   │   ├── entity/
│   │   │   ├── dto/
│   │   │   └── exception/
│   │   └── resources/
│   │       └── application.properties
│   └── test/
├── pom.xml
├── .env.example
└── README.md
```

## Getting Started

### Prerequisites

- Java JDK 21
- Maven 3.9+
- MySQL 8.0

### Configuration

Spring Boot does not load `.env` files automatically. `DB_URL` and `DB_USERNAME` have defaults for MySQL 8.0 on `localhost:3306`; `DB_PASSWORD` is required and must be set in the environment of the same shell or IDE process that starts Maven. Use `DB_PASSWORD` only; do not set `SPRING_DATASOURCE_PASSWORD` as well.

In PowerShell, set it securely in the current session:

```powershell
$secret = Read-Host 'DB_PASSWORD' -AsSecureString
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', $secret).Password
```

`JWT_SECRET` is required, has no default, and must be at least 32 bytes. Generate a random value in the same session:

```powershell
$bytes = New-Object byte[] 48
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
```

Never store a real password in `.env.example`, source files, or documentation.

### Build

```powershell
cd "GM University Management System\backend"
mvn clean package
```

### Run

```powershell
Start-Service -Name MySQL80
cd "GM University Management System\backend"
mvn spring-boot:run
```

The backend will be available at `http://localhost:8080`.

## Health-Check API

```
GET http://localhost:8080/api/health
```

Expected response:

```json
{
  "status": "UP",
  "application": "GM University Management System",
  "backend": "Java Spring Boot"
}
```

## CORS

CORS is configured to allow requests from `http://localhost:5173` (frontend dev server).
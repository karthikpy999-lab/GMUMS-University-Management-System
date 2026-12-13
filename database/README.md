# Database

Database configuration for the GM University Management System.

## Technology

- **MySQL 8.0** — Relational database

## Setup

1. Start the MySQL service (Windows service name: `MySQL80`).
2. Use the existing `gmums` database. The JDBC URL creates it only if it is absent; it does not drop or recreate databases or tables.
3. Do not reset, drop, or modify existing databases and tables, including `manager`.
4. Configure `DB_PASSWORD` in the shell or IDE process that runs the backend. It is required and has no default. Do not store a real password in this file.

## Structure

- `migrations/` — Database migration files
- `seeds/` — Seed data for development and testing
- `schemas/` — Database schema definitions
- `backups/` — Database backup files

## Connection

The backend connects via Spring Data JPA to `gmums` using the JDBC URL configured in `application.properties`. `DB_URL` and `DB_USERNAME` have defaults; `DB_PASSWORD` is supplied through the environment. Use `DB_PASSWORD` only; do not also set `SPRING_DATASOURCE_PASSWORD`.

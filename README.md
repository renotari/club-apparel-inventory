# Gestionale Magazzino Vestiario

A web-based warehouse management system for tracking clothing inventory in a sports club. Built with vanilla JavaScript and PHP, it enables warehouse staff to register stock movements, monitor inventory levels in real-time, and export data to Excel.

## Features

### Warehouse Dashboard
- Real-time stock levels with color-coded indicators (green/yellow/red)
- Total inventory value in CHF
- Search by article name or brand

### Movement Registration
- Two-step form: select articles and sizes, then review with editable prices
- Supports entry (entrata) and exit (uscita) movements
- Atomic transactions with concurrent access safety (`SELECT FOR UPDATE`)
- Price snapshots captured at transaction time for historical accuracy
- Negative stock detection with force-confirm option

### Movement History
- Paginated, grouped by date
- Filters by type, date range, member name, article
- Expandable line items with inline editing (prices, notes, member)

### Issues Panel
- Alerts for negative stock, inactive articles with remaining stock, variants missing prices
- Badge counter on navbar for quick visibility

### Catalog Management (Admin)
- Full CRUD for articles, brands, categories, size groups, and member categories
- Drag-to-reorder articles
- Automatic variant creation when adding sizes or changing size groups
- Price history tracking on every change

### User Management (Admin)
- Two roles: `magazziniere` (warehouse staff) and `admin`
- Create users, reset passwords, disable accounts

### Excel Export
- Three sheets: current stock, yearly movements, article catalog
- Filename: `magazzino_YYYY-MM-DD.xlsx`

## Tech Stack

| Layer       | Technology                          |
|-------------|-------------------------------------|
| Frontend    | HTML5, Vanilla JS (ES6), Bootstrap 5.3 |
| Backend     | PHP 8.3                             |
| Database    | MySQL 8.0                           |
| Auth        | [delight-im/PHP-Auth](https://github.com/delight-im/PHP-Auth) (bcrypt, sessions) |
| Excel       | [PhpSpreadsheet](https://github.com/PHPOffice/PhpSpreadsheet) |
| Testing     | PHPUnit 11, Playwright 1.58        |
| Dev Env     | Docker + Docker Compose              |

## Project Structure

```
├── index.html              # SPA entry point
├── api/                    # REST API endpoints (PHP)
├── includes/               # Shared PHP (auth, CSRF, DB connection)
├── js/                     # Frontend modules (app, api, state, pages)
├── css/                    # Styles (Bootstrap + custom)
├── sql/                    # Database schema and seed data
├── tests/                  # PHPUnit test suites
├── e2e/                    # Playwright end-to-end tests
├── specs/                  # Technical specifications and test plans
├── docker-compose.yml
├── Dockerfile
├── composer.json
└── phpunit.xml
```

## Getting Started

### Prerequisites

- [Docker](https://www.docker.com/) and Docker Compose
- [Node.js](https://nodejs.org/) (for E2E tests only)

### Local Development

```bash
# Start the environment
docker compose up -d

# App is available at http://localhost:8080

# Load the database schema
docker compose exec php mysql -h db -u magazzino -pmagazzino magazzino_test < sql/schema.sql

# Seed with test data
docker compose exec php mysql -h db -u magazzino -pmagazzino magazzino_test < sql/seed_real.sql
```

### Running Tests

```bash
# Reset test database
docker compose exec php php tests/reset_db.php

# Run API/integration tests
docker compose exec php ./vendor/bin/phpunit tests/

# Run E2E tests (requires the app running on localhost:8080)
npm install
npx playwright test
```

## Production Deployment

This application is designed for deployment on [cyon.ch](https://www.cyon.ch/) (Swiss hosting with PHP 8.3+ and MySQL).

1. Run `composer install` locally
2. Upload the project via SFTP (including `vendor/`)
3. Execute `sql/schema.sql` on the production database
4. Execute `sql/seed_real.sql` for initial article catalog and stock
5. Create the first admin user via `setup.php`, then **delete the file immediately**
6. Ensure HTTPS is enabled

### Environment Variables

| Variable    | Description            |
|-------------|------------------------|
| `DB_HOST`   | MySQL host             |
| `DB_PORT`   | MySQL port (default: 3306) |
| `DB_NAME`   | Database name          |
| `DB_USER`   | Database user          |
| `DB_PASS`   | Database password      |
| `APP_ENV`   | `production` or `test` |
| `APP_URL`   | Application base URL   |

## Security

- CSRF token rotation on every mutating request
- PDO prepared statements (SQL injection prevention)
- `htmlspecialchars()` output encoding (XSS prevention)
- Secure session cookies (`HttpOnly`, `Secure`, `SameSite=Strict`)
- 120-minute session inactivity timeout
- Security headers: HSTS, X-Frame-Options, CSP, X-Content-Type-Options
- Server-side role-based authorization on all endpoints

## API Overview

| Method | Endpoint                      | Auth       | Description               |
|--------|-------------------------------|------------|---------------------------|
| POST   | `/api/auth.php`               | Public     | Login / Logout            |
| GET    | `/api/auth.php`               | All        | Session check             |
| GET    | `/api/magazzino.php`          | All        | Stock levels              |
| GET/POST/PUT/DELETE | `/api/movimenti.php` | All     | Movement CRUD             |
| GET    | `/api/articoli.php`           | All        | Article list              |
| POST/PUT/DELETE | `/api/articoli.php`    | Admin      | Article management        |
| GET    | `/api/problemi.php`           | All        | Issues count              |
| GET    | `/api/export_magazzino.php`   | All        | Excel export              |
| *      | `/api/marche.php`             | Admin (w)  | Brand management          |
| *      | `/api/categorie.php`          | Admin (w)  | Category management       |
| *      | `/api/gruppi_taglie.php`      | Admin (w)  | Size group management     |
| *      | `/api/categorie_soci.php`     | Admin (w)  | Member category management|
| *      | `/api/utenti.php`             | Admin      | User management           |

## Database

19 tables total: 14 application tables + 5 authentication tables (delight-im/PHP-Auth).

Key design decisions:
- **Atomic transactions** for all inventory mutations
- **Price snapshots** on every movement (cost and selling price at transaction time)
- **Soft deletes** for articles (preserves movement history)
- **Automatic price history** tracking with validity periods

## License

This project is proprietary software. All rights reserved.

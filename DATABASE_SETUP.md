# Database Setup Guide

## Overview

This project uses **PostgreSQL** as the database with **Prisma ORM** for database management. Prisma handles migrations, schema management, and type-safe database access.

## Database Setup Method

We're using **Prisma Migrate** which is Prisma's built-in migration system. This method:
- Creates and manages database schema
- Tracks migrations in `prisma/migrations/`
- Generates type-safe Prisma Client
- Provides rollback capabilities

## Prerequisites

1. **PostgreSQL 14+** installed and running
2. **Node.js 18+** installed
3. **npm** or **yarn** package manager

## Step-by-Step Setup Instructions

### 1. Install PostgreSQL

#### macOS (using Homebrew):
```bash
brew install postgresql@14
brew services start postgresql@14
```

#### Linux (Ubuntu/Debian):
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
```

#### Windows:
Download and install from: https://www.postgresql.org/download/windows/

### 2. Create Database

Connect to PostgreSQL and create a new database:

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE fueleu_db;

# Create user (optional, or use default postgres user)
CREATE USER fueleu_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE fueleu_db TO fueleu_user;

# Exit psql
\q
```

### 3. Configure Environment Variables

Create a `.env` file in the `backend/` directory:

```bash
cd backend
cp .env.example .env  # If .env.example exists
```

Edit `.env` file with your database connection:

```env
DATABASE_URL="postgresql://username:password@localhost:5432/fueleu_db?schema=public"
PORT=4000
```

**Connection String Format:**
```
postgresql://[user]:[password]@[host]:[port]/[database]?schema=[schema]
```

**Examples:**
- Local with default user: `postgresql://postgres:postgres@localhost:5432/fueleu_db?schema=public`
- With custom user: `postgresql://fueleu_user:password123@localhost:5432/fueleu_db?schema=public`
- Remote database: `postgresql://user:pass@your-host.com:5432/fueleu_db?schema=public`

### 4. Install Dependencies

```bash
cd backend
npm install
```

### 5. Generate Prisma Client

This generates the Prisma Client based on your schema:

```bash
npm run prisma:generate
```

This command:
- Reads `prisma/schema.prisma`
- Generates type-safe Prisma Client in `node_modules/.prisma/client`
- Creates TypeScript types for your models

### 6. Run Database Migrations

This creates the database tables based on your schema:

```bash
npm run prisma:migrate
```

This command:
- Creates migration files in `prisma/migrations/`
- Applies migrations to your database
- Creates all tables: `routes`, `ship_compliance`, `bank_entries`, `bank_applications`, `pools`, `pool_members`

### 7. Seed the Database

Populate the database with initial data:

```bash
npm run prisma:seed
```

This inserts the 5 sample routes from the assignment requirements:
- R001: Container, HFO, 2024, 91.0 gCO2e/MJ (Baseline)
- R002: BulkCarrier, LNG, 2024, 88.0 gCO2e/MJ
- R003: Tanker, MGO, 2024, 93.5 gCO2e/MJ
- R004: RoRo, HFO, 2025, 89.2 gCO2e/MJ
- R005: Container, LNG, 2025, 90.5 gCO2e/MJ

## Database Schema

The database contains 6 tables:

### 1. `routes`
Stores route data with GHG intensity and fuel consumption.
- `id`: Primary key
- `route_id`: Route identifier (R001, R002, etc.)
- `ship_id`: Ship identifier (S001, S002, etc.)
- `vessel_type`: Container, BulkCarrier, Tanker, RoRo
- `fuel_type`: HFO, LNG, MGO
- `year`: Year (2024, 2025)
- `ghg_intensity`: GHG intensity in gCO2e/MJ
- `fuel_consumption`: Fuel consumption in tonnes
- `distance`: Distance in km
- `total_emissions`: Total emissions in tonnes
- `is_baseline`: Boolean flag for baseline route

### 2. `ship_compliance`
Stores computed compliance balances per ship/year.
- `id`: Primary key
- `ship_id`: Ship identifier
- `year`: Year
- `cb_gco2eq`: Compliance balance in gCO2eq
- Unique constraint on `(ship_id, year)`

### 3. `bank_entries`
Stores banked surplus records (Article 20).
- `id`: Primary key
- `ship_id`: Ship identifier
- `year`: Year
- `amount_gco2eq`: Banked amount in gCO2eq

### 4. `bank_applications`
Stores applied banked surplus records.
- `id`: Primary key
- `ship_id`: Ship identifier
- `year`: Year
- `amount_gco2eq`: Applied amount in gCO2eq

### 5. `pools`
Stores pool registry (Article 21).
- `id`: Primary key
- `year`: Year
- `created_at`: Creation timestamp

### 6. `pool_members`
Stores pool member allocations.
- `id`: Primary key
- `pool_id`: Foreign key to `pools`
- `ship_id`: Ship identifier
- `cb_before`: CB before pooling
- `cb_after`: CB after pooling

## Verification

Verify the setup by checking the database:

```bash
psql -U postgres -d fueleu_db

# List tables
\dt

# Check routes data
SELECT * FROM routes;

# Exit
\q
```

## Troubleshooting

### Connection Error
- Verify PostgreSQL is running: `pg_isready`
- Check database name, username, and password in `.env`
- Verify PostgreSQL is listening on port 5432

### Migration Error
- Ensure database exists
- Check user has CREATE TABLE permissions
- Drop and recreate database if needed: `DROP DATABASE fueleu_db; CREATE DATABASE fueleu_db;`

### Prisma Client Not Found
- Run `npm run prisma:generate` after schema changes
- Restart your development server

### Seed Data Not Loading
- Ensure migrations have run successfully
- Check if routes table exists: `SELECT * FROM routes;`
- Re-run seed: `npm run prisma:seed`

## Reset Database

To reset the database (⚠️ **WARNING**: This deletes all data):

```bash
# Drop and recreate database
psql -U postgres -c "DROP DATABASE IF EXISTS fueleu_db;"
psql -U postgres -c "CREATE DATABASE fueleu_db;"

# Run migrations
npm run prisma:migrate

# Seed data
npm run prisma:seed
```

## Development Workflow

1. **Make schema changes**: Edit `prisma/schema.prisma`
2. **Create migration**: `npm run prisma:migrate`
3. **Generate client**: `npm run prisma:generate` (automatically runs with migrate)
4. **Update seed** (if needed): Edit `prisma/seed.ts`
5. **Restart server**: Restart your Node.js server to use new Prisma Client

## Production Deployment

For production:
1. Use environment variables for `DATABASE_URL`
2. Run migrations: `npx prisma migrate deploy`
3. Generate Prisma Client: `npx prisma generate`
4. Never run seed in production (use proper data migration)

## Additional Resources

- Prisma Documentation: https://www.prisma.io/docs
- PostgreSQL Documentation: https://www.postgresql.org/docs/
- Prisma Migrate Guide: https://www.prisma.io/docs/concepts/components/prisma-migrate


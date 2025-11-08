# FuelEU Maritime Compliance Platform

A full-stack application for managing Fuel EU Maritime compliance, including route management, compliance balance calculations, banking, and pooling operations.

## Overview

This platform implements a compliance dashboard for Fuel EU Maritime Regulation (EU) 2023/1805, providing:

- **Routes Management**: View and manage shipping routes with GHG intensity tracking
- **Comparison**: Compare routes against baseline and target intensity
- **Banking**: Bank positive compliance balances for future use (Article 20)
- **Pooling**: Create pools to transfer compliance balances between ships (Article 21)

## Architecture

The application follows **Hexagonal Architecture (Ports & Adapters)** principles:

```
backend/src/
├── core/
│   ├── domain/          # Domain entities and types
│   └── application/     # Use cases (business logic)
├── server/              # HTTP adapters (Express routes)
├── shared/              # Shared utilities (Prisma client)
└── index.ts             # Application entry point

frontend/src/
├── components/          # React components (UI adapters)
├── api.ts              # API client (infrastructure adapter)
├── types.ts            # TypeScript types
└── App.tsx             # Main application component
```

### Key Principles

- **Core** contains business logic with no framework dependencies
- **Adapters** handle framework-specific implementations (Express, React, Prisma)
- **Ports** define interfaces between core and adapters
- **Dependency Inversion**: Core depends on abstractions, not implementations

## Tech Stack

### Backend
- **Node.js** + **TypeScript**
- **Express.js** (HTTP server)
- **PostgreSQL** (database)
- **Prisma** (ORM)
- **Jest** (testing)

### Frontend
- **React** + **TypeScript**
- **TailwindCSS** (styling)
- **Vite** (build tool)
- **Axios** (HTTP client)

## Setup & Run Instructions

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
Create a `.env` file in the backend directory:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/fueleu_db?schema=public"
PORT=4000
```

4. Generate Prisma client:
```bash
npm run prisma:generate
```

5. Run database migrations:
```bash
npm run prisma:migrate
```

6. Seed the database:
```bash
npm run prisma:seed
```

7. Start the development server:
```bash
npm run dev
```

The backend API will be available at `http://localhost:4000`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

## How to Execute Tests

### Backend Tests

```bash
cd backend
npm test
```

This will run all unit tests for use cases.

### Frontend Tests

(To be implemented)

## API Endpoints

### Routes
- `GET /routes` - Get all routes (with optional filters: vesselType, fuelType, year)
- `POST /routes/:id/baseline` - Set a route as baseline
- `GET /routes/comparison` - Get comparison data (baseline vs others)

### Compliance
- `GET /compliance/cb?shipId=&year=` - Compute and get compliance balance
- `GET /compliance/adjusted-cb?shipId=&year=` - Get adjusted CB (after banking/applying)

### Banking (Article 20)
- `GET /banking/records?shipId=&year=` - Get banking records
- `POST /banking/bank` - Bank positive CB
- `POST /banking/apply` - Apply banked surplus to deficit

### Pooling (Article 21)
- `POST /pools` - Create a pool with members

## Core Formulas

- **Target Intensity (2025)**: 89.3368 gCO2e/MJ
- **Energy in scope**: `fuelConsumption × 41,000 MJ/t`
- **Compliance Balance (CB)**: `(Target - Actual) × Energy in scope`
- **Percent Difference**: `((comparison / baseline) - 1) × 100`

## Database Schema

- `routes` - Route data with GHG intensity and fuel consumption
- `ship_compliance` - Computed compliance balances per ship/year
- `bank_entries` - Banked surplus records
- `bank_applications` - Applied banked surplus records
- `pools` - Pool registry
- `pool_members` - Pool member allocations with before/after CB

## Screenshots / Sample Requests

### Routes Tab
- Displays all routes with filters for vessel type, fuel type, and year
- Allows setting baseline route
- Shows route details including GHG intensity and fuel consumption

### Compare Tab
- Compares routes against baseline
- Visual chart showing GHG intensity comparison
- Table with percent difference and compliance status

### Banking Tab
- Compute compliance balance for a ship
- Bank positive CB for future use
- Apply banked surplus to cover deficits

### Pooling Tab
- Select multiple ships for pooling
- Create pools with automatic allocation
- View pool results with before/after CB values

## Development Notes

- TypeScript strict mode is enabled
- All API responses follow consistent error handling
- Frontend uses proxy to communicate with backend API
- Database migrations are managed through Prisma

## License

ISC

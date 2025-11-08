# Complete Setup Instructions

## Quick Start

Follow these steps to get the application running:

## 1. Prerequisites

- **Node.js 18+** (check with `node --version`)
- **PostgreSQL 14+** (check with `psql --version`)
- **npm** or **yarn**

## 2. Database Setup

### Install PostgreSQL

**macOS:**
```bash
brew install postgresql@14
brew services start postgresql@14
```

**Linux:**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
```

**Windows:**
Download from https://www.postgresql.org/download/windows/

### Create Database

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE fueleu_db;

# Exit
\q
```

## 3. Backend Setup

```bash
# Navigate to backend
cd backend

# Install dependencies
npm install

# Create .env file
cat > .env << EOF
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/fueleu_db?schema=public"
PORT=4000
EOF

# Generate Prisma Client
npm run prisma:generate

# Run migrations (creates tables)
npm run prisma:migrate

# Seed database (adds sample data)
npm run prisma:seed

# Start backend server
npm run dev
```

Backend will run on `http://localhost:4000`

## 4. Frontend Setup

```bash
# Open new terminal, navigate to frontend
cd frontend

# Install dependencies
npm install

# Start frontend server
npm run dev
```

Frontend will run on `http://localhost:3000`

## 5. Verify Installation

1. Open browser: `http://localhost:3000`
2. You should see the FuelEU Compliance Dashboard
3. Navigate through all 4 tabs:
   - **Routes**: Should show 5 routes
   - **Compare**: Should show comparison data
   - **Banking**: Should allow CB computation
   - **Pooling**: Should allow pool creation

## Common Issues & Solutions

### Database Connection Error
```bash
# Check if PostgreSQL is running
pg_isready

# Verify database exists
psql -U postgres -l | grep fueleu_db

# Check .env file has correct DATABASE_URL
cat backend/.env
```

### Port Already in Use
```bash
# Change PORT in backend/.env
PORT=4001

# Or kill process on port 4000
lsof -ti:4000 | xargs kill
```

### Prisma Client Not Found
```bash
cd backend
npm run prisma:generate
```

### Migration Errors
```bash
# Reset database (⚠️ deletes all data)
psql -U postgres -c "DROP DATABASE IF EXISTS fueleu_db;"
psql -U postgres -c "CREATE DATABASE fueleu_db;"
cd backend
npm run prisma:migrate
npm run prisma:seed
```

## Running Tests

```bash
# Backend tests
cd backend
npm test

# Frontend build test
cd frontend
npm run build
```

## Project Structure

```
fueleu-compliance/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma      # Database schema
│   │   ├── seed.ts            # Seed data
│   │   └── migrations/        # Migration files
│   ├── src/
│   │   ├── core/              # Business logic (hexagonal architecture)
│   │   ├── server/            # HTTP routes (adapters)
│   │   └── shared/            # Shared utilities
│   └── .env                   # Environment variables
├── frontend/
│   ├── src/
│   │   ├── components/        # React components
│   │   ├── api.ts             # API client
│   │   └── App.tsx            # Main app
│   └── vite.config.ts         # Vite configuration
└── README.md
```

## Environment Variables

### Backend (.env)
```env
DATABASE_URL="postgresql://user:password@localhost:5432/fueleu_db?schema=public"
PORT=4000
```

### Frontend
No environment variables needed (uses proxy to backend)

## API Endpoints

- `GET /routes` - Get all routes
- `POST /routes/:id/baseline` - Set baseline
- `GET /routes/comparison` - Get comparison data
- `GET /compliance/cb` - Compute CB
- `GET /compliance/adjusted-cb` - Get adjusted CB
- `GET /banking/records` - Get banking records
- `POST /banking/bank` - Bank positive CB
- `POST /banking/apply` - Apply banked surplus
- `POST /pools` - Create pool

## Development Commands

### Backend
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm test             # Run tests
npm run prisma:generate  # Generate Prisma Client
npm run prisma:migrate   # Run migrations
npm run prisma:seed      # Seed database
```

### Frontend
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
```

## Next Steps

1. Read `README.md` for architecture overview
2. Read `DATABASE_SETUP.md` for detailed database setup
3. Read `AGENT_WORKFLOW.md` for AI agent usage documentation
4. Read `REFLECTION.md` for development reflections

## Support

If you encounter issues:
1. Check error messages in terminal
2. Verify database is running and accessible
3. Check `.env` file configuration
4. Ensure all dependencies are installed
5. Try resetting database (see Common Issues)


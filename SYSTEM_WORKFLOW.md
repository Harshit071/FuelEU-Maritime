# System Workflow & Database Operations

## How the System Works

### 1. Database Schema Overview

The system uses 6 main tables:

#### `routes` Table
Stores route data with GHG intensity and fuel consumption.
```sql
- id: Primary key
- route_id: Route identifier (R001, R002, etc.)
- ship_id: Ship identifier (S001, S002, etc.)
- vessel_type: Container, BulkCarrier, Tanker, RoRo
- fuel_type: HFO, LNG, MGO
- year: Year (2024, 2025)
- ghg_intensity: GHG intensity in gCO2e/MJ
- fuel_consumption: Fuel consumption in tonnes
- distance: Distance in km
- total_emissions: Total emissions in tonnes
- is_baseline: Boolean flag for baseline route
```

#### `ship_compliance` Table
Stores computed compliance balances per ship/year.
```sql
- id: Primary key
- ship_id: Ship identifier
- year: Year
- cb_gco2eq: Compliance balance in gCO2eq
- Unique constraint: (ship_id, year)
```

#### `bank_entries` Table
Stores banked surplus records (Article 20).
```sql
- id: Primary key
- ship_id: Ship identifier
- year: Year
- amount_gco2eq: Banked amount in gCO2eq
```

#### `bank_applications` Table
Stores applied banked surplus records.
```sql
- id: Primary key
- ship_id: Ship identifier
- year: Year
- amount_gco2eq: Applied amount in gCO2eq
```

#### `pools` Table
Stores pool registry (Article 21).
```sql
- id: Primary key
- year: Year
- created_at: Creation timestamp
```

#### `pool_members` Table
Stores pool member allocations.
```sql
- id: Primary key
- pool_id: Foreign key to pools
- ship_id: Ship identifier
- cb_before: CB before pooling
- cb_after: CB after pooling
```

## API Workflow

### Routes API

#### GET /routes
**Purpose**: Fetch all routes with optional filters
**Database Operation**: 
```sql
SELECT * FROM routes 
WHERE (vessel_type = ? OR ? IS NULL)
  AND (fuel_type = ? OR ? IS NULL)
  AND (year = ? OR ? IS NULL)
ORDER BY id ASC
```
**Response**: Array of route objects

#### POST /routes/:id/baseline
**Purpose**: Set a route as baseline
**Database Operation**:
```sql
BEGIN TRANSACTION;
UPDATE routes SET is_baseline = false;
UPDATE routes SET is_baseline = true WHERE id = ?;
COMMIT;
```
**Response**: `{"ok": true}`

#### GET /routes/comparison
**Purpose**: Compare routes against baseline
**Database Operation**:
```sql
-- Get baseline
SELECT * FROM routes WHERE is_baseline = true LIMIT 1;

-- Get other routes
SELECT * FROM routes WHERE id != ?;
```
**Business Logic**: Calculate percentDiff and compliance status
**Response**: Comparison data with percentDiff and compliant flags

### Compliance API

#### GET /compliance/cb?shipId=&year=
**Purpose**: Compute and store compliance balance
**Database Operation**:
```sql
-- Find route for ship
SELECT * FROM routes 
WHERE ship_id = ? AND year = ?
ORDER BY year DESC LIMIT 1;

-- Calculate CB: (Target - Actual) × Energy
-- Energy = fuel_consumption × 41000 MJ/t
-- CB = (89.3368 - ghg_intensity) × (fuel_consumption × 41000)

-- Upsert compliance record
INSERT INTO ship_compliance (ship_id, year, cb_gco2eq)
VALUES (?, ?, ?)
ON CONFLICT (ship_id, year) 
UPDATE SET cb_gco2eq = ?;
```
**Response**: `{shipId, year, cb_before}`

#### GET /compliance/adjusted-cb?shipId=&year=
**Purpose**: Get adjusted CB after banking/applying
**Database Operation**:
```sql
-- Get base CB
SELECT cb_gco2eq FROM ship_compliance 
WHERE ship_id = ? AND year = ?;

-- Get banked amount
SELECT SUM(amount_gco2eq) FROM bank_entries 
WHERE ship_id = ? AND year = ?;

-- Get applied amount
SELECT SUM(amount_gco2eq) FROM bank_applications 
WHERE ship_id = ? AND year = ?;

-- Calculate: adjusted_cb = base_cb - banked + applied
```
**Response**: `{shipId, year, cb_before, applied, cb_after}`

### Banking API (Article 20)

#### POST /banking/bank
**Purpose**: Bank positive CB for future use
**Database Operation**:
```sql
-- Get current CB
SELECT cb_gco2eq FROM ship_compliance 
WHERE ship_id = ? AND year = ?;

-- Get already banked
SELECT SUM(amount_gco2eq) FROM bank_entries 
WHERE ship_id = ? AND year = ?;

-- Get already applied
SELECT SUM(amount_gco2eq) FROM bank_applications 
WHERE ship_id = ? AND year = ?;

-- Calculate available: cb - banked + applied
-- If available > 0, create bank entry
INSERT INTO bank_entries (ship_id, year, amount_gco2eq)
VALUES (?, ?, ?);
```
**Response**: Banking entry with KPIs

#### POST /banking/apply
**Purpose**: Apply banked surplus to cover deficit
**Database Operation**:
```sql
-- Get available banked
SELECT SUM(amount_gco2eq) FROM bank_entries 
WHERE ship_id = ? AND year = ?;

-- Get already applied
SELECT SUM(amount_gco2eq) FROM bank_applications 
WHERE ship_id = ? AND year = ?;

-- Available = banked - applied
-- If amount <= available, create application
INSERT INTO bank_applications (ship_id, year, amount_gco2eq)
VALUES (?, ?, ?);
```
**Response**: Application record with KPIs

#### GET /banking/records?shipId=&year=
**Purpose**: Get banking records
**Database Operation**:
```sql
SELECT * FROM bank_entries 
WHERE (ship_id = ? OR ? IS NULL)
  AND year = ?
ORDER BY id DESC;
```
**Response**: Array of banking records

### Pooling API (Article 21)

#### POST /pools
**Purpose**: Create pool with multiple ships
**Database Operation**:
```sql
-- Get adjusted CB for all ships
FOR EACH ship_id:
  SELECT cb_gco2eq FROM ship_compliance WHERE ship_id = ? AND year = ?;
  SELECT SUM(amount_gco2eq) FROM bank_entries WHERE ship_id = ? AND year = ?;
  SELECT SUM(amount_gco2eq) FROM bank_applications WHERE ship_id = ? AND year = ?;
  adjusted_cb = cb - banked + applied;

-- Validate pool sum >= 0
-- Run greedy allocation algorithm
-- Create pool
INSERT INTO pools (year) VALUES (?);

-- Create pool members
FOR EACH member:
  INSERT INTO pool_members (pool_id, ship_id, cb_before, cb_after)
  VALUES (?, ?, ?, ?);
```
**Response**: Pool with member allocations

## Data Flow Example

### Complete Workflow: Routes → Compliance → Banking → Pooling

#### Step 1: View Routes
```
GET /routes
→ Database: SELECT * FROM routes
→ Response: All 5 routes displayed
```

#### Step 2: Set Baseline
```
POST /routes/1/baseline
→ Database: UPDATE routes SET is_baseline = true WHERE id = 1
→ Response: {"ok": true}
```

#### Step 3: Compare Routes
```
GET /routes/comparison
→ Database: Get baseline + other routes
→ Business Logic: Calculate percentDiff = ((comparison/baseline) - 1) × 100
→ Response: Comparison data with compliance status
```

#### Step 4: Compute Compliance Balance
```
GET /compliance/cb?shipId=S001&year=2024
→ Database: Get route for S001 in 2024
→ Business Logic: CB = (89.3368 - 91.0) × (5000 × 41000) = -34,000,000 gCO2eq
→ Database: INSERT/UPDATE ship_compliance
→ Response: {shipId: "S001", year: 2024, cb_before: -34000000}
```

#### Step 5: Bank Positive CB
```
POST /banking/bank (for ship with positive CB)
→ Database: Check if CB > 0
→ Database: INSERT INTO bank_entries
→ Response: Banking entry created
```

#### Step 6: Apply Banked Surplus
```
POST /banking/apply
→ Database: Check available banked amount
→ Database: INSERT INTO bank_applications
→ Response: Application record created
```

#### Step 7: Create Pool
```
POST /pools
→ Database: Get adjusted CB for all selected ships
→ Business Logic: Run greedy allocation algorithm
→ Database: INSERT INTO pools
→ Database: INSERT INTO pool_members (with before/after CB)
→ Response: Pool with allocations
```

## Database Queries for Verification

### Check Routes
```sql
SELECT route_id, ship_id, vessel_type, year, ghg_intensity, is_baseline 
FROM routes 
ORDER BY id;
```

### Check Compliance Balances
```sql
SELECT ship_id, year, cb_gco2eq 
FROM ship_compliance 
ORDER BY ship_id, year;
```

### Check Banking
```sql
-- Banked amounts
SELECT ship_id, year, amount_gco2eq 
FROM bank_entries 
ORDER BY id;

-- Applied amounts
SELECT ship_id, year, amount_gco2eq 
FROM bank_applications 
ORDER BY id;
```

### Check Pools
```sql
-- Pool info
SELECT id, year, created_at 
FROM pools 
ORDER BY id;

-- Pool members
SELECT pm.pool_id, pm.ship_id, pm.cb_before, pm.cb_after
FROM pool_members pm
JOIN pools p ON pm.pool_id = p.id
ORDER BY pm.pool_id, pm.ship_id;
```

## Key Formulas

### Compliance Balance (CB)
```
CB = (Target Intensity - Actual Intensity) × Energy in Scope
Energy in Scope = Fuel Consumption × 41,000 MJ/t
Target Intensity (2025) = 89.3368 gCO2e/MJ
```

### Percent Difference
```
percentDiff = ((Comparison / Baseline) - 1) × 100
```

### Adjusted CB
```
Adjusted CB = Base CB - Banked Amount + Applied Amount
```

## System Architecture Flow

```
Frontend (React)
    ↓
API Client (Axios)
    ↓
Backend API (Express)
    ↓
Business Logic (Use Cases)
    ↓
Database Adapter (Prisma)
    ↓
PostgreSQL Database
```

## Example: Complete User Journey

1. **User opens Routes tab**
   - Frontend calls: `GET /routes`
   - Backend queries: `SELECT * FROM routes`
   - Displays 5 routes in table

2. **User sets baseline**
   - Frontend calls: `POST /routes/1/baseline`
   - Backend updates: `UPDATE routes SET is_baseline = true WHERE id = 1`
   - Route R001 marked as baseline

3. **User views Compare tab**
   - Frontend calls: `GET /routes/comparison`
   - Backend calculates percentDiff for each route
   - Displays comparison table and chart

4. **User computes CB**
   - Frontend calls: `GET /compliance/cb?shipId=S001&year=2024`
   - Backend calculates CB and stores in `ship_compliance`
   - Displays CB value

5. **User banks CB (if positive)**
   - Frontend calls: `POST /banking/bank`
   - Backend creates entry in `bank_entries`
   - CB is banked for future use

6. **User applies banked amount**
   - Frontend calls: `POST /banking/apply`
   - Backend creates entry in `bank_applications`
   - Adjusted CB increases

7. **User creates pool**
   - Frontend calls: `POST /pools` with selected ships
   - Backend runs allocation algorithm
   - Creates pool and members in database
   - Displays before/after CB for each member

This workflow demonstrates how data flows through the system from frontend to database and back.


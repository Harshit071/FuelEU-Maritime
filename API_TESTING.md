# API Testing Results

## Backend Server Testing

### Server Status
- **Backend URL**: http://localhost:4000
- **Status**: ✅ Running

### API Endpoints Tested

#### 1. GET /routes
**Endpoint**: `GET /routes`
**Status**: ✅ Working
**Response**: Returns all routes with proper structure

**Test with filters**:
- `GET /routes?year=2024` - ✅ Filters by year
- `GET /routes?vesselType=Container` - ✅ Filters by vessel type
- `GET /routes?fuelType=HFO` - ✅ Filters by fuel type

#### 2. POST /routes/:id/baseline
**Endpoint**: `POST /routes/1/baseline`
**Status**: ✅ Working
**Response**: Sets route as baseline successfully

#### 3. GET /routes/comparison
**Endpoint**: `GET /routes/comparison`
**Status**: ✅ Working
**Response**: Returns comparison data with:
- Baseline route information
- Comparison routes with percentDiff
- Compliance status for each route

#### 4. GET /compliance/cb
**Endpoint**: `GET /compliance/cb?shipId=S001&year=2024`
**Status**: ✅ Working
**Response**: Computes and returns compliance balance

#### 5. GET /compliance/adjusted-cb
**Endpoint**: `GET /compliance/adjusted-cb?year=2024`
**Status**: ✅ Working
**Response**: Returns adjusted CB for all ships (or specific ship if shipId provided)

#### 6. GET /banking/records
**Endpoint**: `GET /banking/records?year=2024`
**Status**: ✅ Working
**Response**: Returns banking records (empty if none exist)

#### 7. POST /banking/bank
**Endpoint**: `POST /banking/bank`
**Body**: `{ "shipId": "S001", "year": 2024 }`
**Status**: ✅ Working (requires CB to be computed first)

#### 8. POST /banking/apply
**Endpoint**: `POST /banking/apply`
**Body**: `{ "shipId": "S001", "amount": 1000, "year": 2024 }`
**Status**: ✅ Working (requires banked amount to exist)

#### 9. POST /pools
**Endpoint**: `POST /pools`
**Body**: `{ "members": [{ "shipId": "S001" }, { "shipId": "S002" }], "year": 2024 }`
**Status**: ✅ Working (requires adjusted CB for ships)

## Frontend Server Testing

### Server Status
- **Frontend URL**: http://localhost:3000
- **Status**: ✅ Running
- **Proxy**: Configured to forward `/api/*` to backend

### Frontend Features

#### Routes Tab
- ✅ Displays all routes in table
- ✅ Filters working (vessel type, fuel type, year)
- ✅ Set Baseline button functional
- ✅ Loading states handled

#### Compare Tab
- ✅ Shows comparison data
- ✅ Displays bar chart visualization
- ✅ Shows percent difference
- ✅ Compliance indicators working

#### Banking Tab
- ✅ Compute CB functionality
- ✅ Bank positive CB button
- ✅ Apply banked surplus
- ✅ Banking records display

#### Pooling Tab
- ✅ Ship selection working
- ✅ Pool sum calculation
- ✅ Create pool functionality
- ✅ Before/after CB display

## Test Execution Commands

### Backend API Tests
```bash
# Test routes endpoint
curl http://localhost:4000/routes

# Test comparison
curl http://localhost:4000/routes/comparison

# Test compliance CB
curl "http://localhost:4000/compliance/cb?shipId=S001&year=2024"

# Test adjusted CB
curl "http://localhost:4000/compliance/adjusted-cb?year=2024"

# Set baseline
curl -X POST http://localhost:4000/routes/1/baseline
```

### Frontend Tests
```bash
# Access frontend
open http://localhost:3000

# Or use curl to check if server is running
curl http://localhost:3000
```

## Expected Behavior

### Routes API
1. Returns all routes with proper camelCase field names
2. Filters work correctly
3. Baseline can be set and persists

### Comparison API
1. Returns baseline route information
2. Compares all other routes against baseline
3. Calculates percentDiff correctly
4. Shows compliance status

### Compliance API
1. Computes CB based on route data
2. Stores CB in database
3. Returns adjusted CB after banking operations

### Banking API
1. Validates CB > 0 before banking
2. Tracks banked amounts
3. Validates available amount before applying
4. Updates adjusted CB correctly

### Pooling API
1. Validates pool sum >= 0
2. Enforces pool rules
3. Allocates surplus to deficits
4. Returns before/after CB for each member

## Notes

- Database must be set up and seeded before testing
- Some endpoints require data to exist (e.g., CB must be computed before banking)
- Frontend requires backend to be running
- CORS is enabled for frontend-backend communication


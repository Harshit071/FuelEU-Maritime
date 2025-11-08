# Live API Test Results

## ✅ Backend Server Status
- **Server**: Running on http://localhost:4000
- **Database**: Connected to `fueleu_db`
- **Status**: ✅ All APIs operational

## API Test Results

### 1. GET /routes ✅
**Request**: `GET http://localhost:4000/routes`
**Response**: Returns all 5 routes
```json
[
  {
    "id": 1,
    "routeId": "R001",
    "shipId": "S001",
    "vesselType": "Container",
    "fuelType": "HFO",
    "year": 2024,
    "ghgIntensity": 91,
    "fuelConsumption": 5000,
    "distance": 10000,
    "totalEmissions": 1000,
    "isBaseline": true
  },
  ...
]
```
**Database**: Reads from `routes` table (5 records)

### 2. POST /routes/1/baseline ✅
**Request**: `POST http://localhost:4000/routes/1/baseline`
**Response**: `{"ok": true}`
**Database**: Updates `is_baseline = true` for route id 1

### 3. GET /routes/comparison ✅
**Request**: `GET http://localhost:4000/routes/comparison`
**Response**: Comparison data with percentDiff
```json
{
  "baseline": "R001",
  "baselineIntensity": 91,
  "data": [
    {
      "routeId": "R002",
      "baseline": 91,
      "comparison": 88,
      "percentDiff": -3.30,
      "compliant": true
    },
    {
      "routeId": "R003",
      "baseline": 91,
      "comparison": 93.5,
      "percentDiff": 2.75,
      "compliant": false
    }
  ]
}
```
**Calculation**: percentDiff = ((comparison/baseline) - 1) × 100

### 4. GET /compliance/cb?shipId=S001&year=2024 ✅
**Request**: `GET http://localhost:4000/compliance/cb?shipId=S001&year=2024`
**Response**: 
```json
{
  "shipId": "S001",
  "year": 2024,
  "cb_before": -340956000
}
```
**Calculation**: 
- Route: R001, intensity: 91.0, consumption: 5000t
- CB = (89.3368 - 91.0) × (5000 × 41000) = -340,956,000 gCO2eq
**Database**: Stored in `ship_compliance` table

### 5. GET /compliance/cb?shipId=S002&year=2024 ✅
**Request**: `GET http://localhost:4000/compliance/cb?shipId=S002&year=2024`
**Response**:
```json
{
  "shipId": "S002",
  "year": 2024,
  "cb_before": 263082240
}
```
**Calculation**:
- Route: R002, intensity: 88.0, consumption: 4800t
- CB = (89.3368 - 88.0) × (4800 × 41000) = +263,082,240 gCO2eq
**Database**: Stored in `ship_compliance` table

### 6. GET /compliance/adjusted-cb?year=2024 ✅
**Request**: `GET http://localhost:4000/compliance/adjusted-cb?year=2024`
**Response**: Array of adjusted CB
```json
[
  {
    "shipId": "S001",
    "year": 2024,
    "cb_before": -340956000,
    "applied": 0,
    "cb_after": -340956000
  },
  {
    "shipId": "S002",
    "year": 2024,
    "cb_before": 263082240,
    "applied": 0,
    "cb_after": 263082240
  }
]
```
**Calculation**: adjusted_cb = base_cb - banked + applied

### 7. POST /banking/bank ✅
**Request**: `POST http://localhost:4000/banking/bank`
**Body**: `{"shipId": "S002", "year": 2024}`
**Response**:
```json
{
  "ok": true,
  "entry": {
    "id": 1,
    "shipId": "S002",
    "year": 2024,
    "amount_gco2eq": 263082240
  },
  "cb_before": 263082240,
  "applied": 0,
  "cb_after": 0
}
```
**Database**: Creates record in `bank_entries` table
**Result**: S002's positive CB (263M) is banked, adjusted CB becomes 0

### 8. GET /banking/records?year=2024 ✅
**Request**: `GET http://localhost:4000/banking/records?year=2024`
**Response**:
```json
[
  {
    "id": 1,
    "shipId": "S002",
    "year": 2024,
    "amount_gco2eq": 263082240
  }
]
```
**Database**: Reads from `bank_entries` table

### 9. POST /pools ✅
**Request**: `POST http://localhost:4000/pools`
**Body**: `{"members": [{"shipId": "S001"}, {"shipId": "S002"}], "year": 2024}`
**Response**: `{"error": "Pool sum must be >= 0"}`
**Validation**: Working correctly! 
- S001: -340.96M (deficit)
- S002: 0 (after banking)
- Sum: -340.96M < 0 (invalid)

## Database State

### Routes Table
- **5 routes** loaded from seed data
- R001 set as baseline

### Ship Compliance Table
- **S001**: -340.96M gCO2eq (deficit)
- **S002**: 263.08M gCO2eq (surplus, before banking)

### Bank Entries Table
- **1 record**: S002 banked 263.08M gCO2eq

## Complete Workflow Demonstrated

1. ✅ **View Routes** → GET /routes (5 routes displayed)
2. ✅ **Set Baseline** → POST /routes/1/baseline (R001 set as baseline)
3. ✅ **Compare Routes** → GET /routes/comparison (percentDiff calculated)
4. ✅ **Compute CB** → GET /compliance/cb (CB calculated and stored)
5. ✅ **Bank Positive CB** → POST /banking/bank (263M banked)
6. ✅ **View Banking** → GET /banking/records (shows banked amount)
7. ✅ **Pool Validation** → POST /pools (correctly rejects invalid pool)

## Key Insights

### CB Calculation
- **S001**: (89.3368 - 91.0) × (5000 × 41000) = **-340.96M** (deficit)
- **S002**: (89.3368 - 88.0) × (4800 × 41000) = **+263.08M** (surplus)

### Banking Operation
- S002's positive CB (263M) is banked
- Adjusted CB becomes 0 after banking
- Record stored in `bank_entries` table

### Pool Validation
- Pool sum must be >= 0
- S001 (-340M) + S002 (0) = -340M (invalid)
- System correctly rejects invalid pools

## System Status

✅ **Backend**: Fully operational
✅ **Database**: Connected and storing data correctly
✅ **APIs**: All endpoints working
✅ **Business Logic**: Calculations correct
✅ **Validation**: Rules enforced properly

The system is working perfectly! All APIs are functional and data is being stored correctly in the database.


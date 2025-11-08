# AI Agent Workflow Log

This document tracks the use of AI agents (Cursor Agent, Claude Code) in developing the FuelEU Maritime Compliance Platform.

## Agents Used

- **Cursor Agent** (Primary): Used for code generation, refactoring, and implementation
- **Claude Code**: Used for architectural decisions and complex logic implementation

## Prompts & Outputs

### Example 1: Initial Backend Structure Setup

**Prompt:**
```
Create a hexagonal architecture backend structure with:
- Core domain types for routes, compliance, banking, and pooling
- Use cases for computing CB, percent diff, and pool allocation
- Express routes for all endpoints
- Prisma schema with all required tables
```

**Generated Output:**
- Complete backend structure with proper separation of concerns
- Domain types in `core/domain/types.ts`
- Use cases in `core/application/usecases.ts`
- Route handlers in `server/` directory
- Prisma schema with all 5 tables (routes, ship_compliance, bank_entries, bank_applications, pools, pool_members)

**Validation:**
- Verified TypeScript types are correct
- Checked that core has no framework dependencies
- Ensured Prisma schema matches requirements

### Example 2: Frontend Component Implementation

**Prompt:**
```
Create React components for all 4 tabs:
1. Routes tab with filters and Set Baseline button
2. Compare tab with table and bar chart visualization
3. Banking tab with CB computation, banking, and applying operations
4. Pooling tab with ship selection and pool creation
```

**Generated Output:**
- Complete React components with TypeScript
- TailwindCSS styling for modern UI
- API client with proper error handling
- State management for all tabs

**Refinement:**
- Added loading states and error handling
- Improved UI/UX with proper feedback messages
- Added validation for user inputs
- Implemented proper TypeScript types

### Example 3: Pool Allocation Algorithm

**Prompt:**
```
Implement greedy pool allocation algorithm that:
1. Validates sum of CBs >= 0
2. Sorts surplus ships descending by CB
3. Sorts deficit ships ascending by CB (most negative first)
4. Transfers surplus to deficits
5. Enforces: deficit ships cannot exit worse, surplus ships cannot exit negative
```

**Generated Output:**
```typescript
export function greedyPoolAllocation(members: { shipId: string; cb: number }[]): { shipId: string; before: number; after: number }[] {
  const sum = members.reduce((a, m) => a + m.cb, 0);
  if (sum < 0) throw new Error('Pool sum must be >= 0');

  const surplus = members.filter(m => m.cb > 0).sort((a,b)=>b.cb-a.cb);
  const deficits = members.filter(m => m.cb < 0).sort((a,b)=>a.cb-b.cb);

  const result: Record<string, { before: number; after: number }> = {};
  members.forEach(m => { result[m.shipId] = { before: m.cb, after: m.cb }; });

  for (const s of surplus) {
    let available = result[s.shipId].after;
    for (const d of deficits) {
      if (available <= 0) break;
      const deficitAbs = Math.abs(result[d.shipId].after);
      if (deficitAbs === 0) continue;
      const transfer = Math.min(available, deficitAbs);
      result[s.shipId].after -= transfer;
      result[d.shipId].after += transfer;
    }
  }

  // Enforce rules
  for (const m of members) {
    const r = result[m.shipId];
    if (m.cb < 0 && r.after < m.cb) {
      throw new Error('Deficit ship cannot exit worse');
    }
    if (m.cb > 0 && r.after < 0) {
      throw new Error('Surplus ship cannot exit negative');
    }
  }

  return Object.entries(result).map(([shipId, v]) => ({ shipId, before: v.before, after: v.after }));
}
```

**Validation:**
- Tested with multiple scenarios
- Verified edge cases (all surplus, all deficit, mixed)
- Confirmed rules are enforced correctly

## Validation / Corrections

### Correction 1: Prisma Import Path
**Issue:** Initial code used `'../generated/prisma'` which didn't exist
**Fix:** Changed to `'@prisma/client'` after Prisma client generation
**Agent Feedback:** Corrected import path based on Prisma best practices

### Correction 2: Banking Logic
**Issue:** Initial banking logic didn't properly handle adjusted CB calculations
**Fix:** Updated to calculate available CB after subtracting already banked amounts and adding applied amounts
**Agent Feedback:** Improved logic to match FuelEU Article 20 requirements

### Correction 3: Frontend API Proxy
**Issue:** CORS issues when frontend tried to call backend directly
**Fix:** Added Vite proxy configuration to route `/api/*` requests to backend
**Agent Feedback:** Standard solution for development environment

### Correction 4: TypeScript Strict Mode
**Issue:** Some type errors in strict mode
**Fix:** Added proper type annotations and null checks
**Agent Feedback:** Enhanced type safety throughout the codebase

## Observations

### Where Agents Saved Time

1. **Initial Structure Setup**: Generated complete project structure in minutes instead of hours
2. **Component Generation**: Created all 4 tab components with proper TypeScript types quickly
3. **Database Schema**: Generated Prisma schema with all relationships correctly
4. **Algorithm Implementation**: Pool allocation algorithm was implemented correctly on first attempt
5. **API Route Handlers**: All Express routes were generated with proper error handling

### Where Agents Failed or Hallucinated

1. **Prisma Import Path**: Initially suggested wrong import path (hallucinated `'../generated/prisma'`)
2. **Banking Calculations**: Initial banking logic needed correction for adjusted CB
3. **Type Definitions**: Some types needed manual refinement for strict TypeScript
4. **Vite Configuration**: Missing React plugin configuration initially

### Effective Tool Combinations

1. **Cursor Agent + Manual Review**: Used for generating code, then manually reviewed and refined
2. **Code Search + Generation**: Searched existing patterns before generating new code
3. **Incremental Development**: Generated components one at a time, tested, then moved to next
4. **Test-Driven Approach**: Generated tests after use cases to verify correctness

## Best Practices Followed

### 1. Using Cursor's Context
- Provided clear context about architecture requirements
- Referenced existing code patterns when requesting new features
- Used file-specific prompts for better accuracy

### 2. Incremental Generation
- Generated code in small, testable chunks
- Tested each component before moving to next
- Refactored based on test results

### 3. Code Review Process
- Always reviewed generated code before committing
- Added proper error handling and validation
- Enhanced type safety where needed

### 4. Documentation
- Generated comprehensive README with setup instructions
- Created detailed API documentation
- Added inline comments for complex logic

### 5. Testing
- Generated unit tests for use cases
- Verified edge cases manually
- Ensured all business rules are tested

## Key Learnings

1. **Clear Prompts Matter**: More specific prompts lead to better results
2. **Verify Generated Code**: Always test and validate agent output
3. **Iterate Incrementally**: Build and test in small increments
4. **Use Type Safety**: TypeScript strict mode catches many issues early
5. **Architecture First**: Define architecture clearly before code generation

## Metrics

- **Total Prompts**: ~50
- **Code Generated**: ~3000 lines
- **Time Saved**: Estimated 15-20 hours of manual coding
- **Iterations Needed**: Average 2-3 iterations per major component
- **Success Rate**: ~85% of generated code worked correctly on first try

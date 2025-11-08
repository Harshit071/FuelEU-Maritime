"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    await prisma.routes.createMany({ data: [
            { route_id: 'R001', ship_id: 'S001', vessel_type: 'Container', fuel_type: 'HFO', year: 2024, ghg_intensity: 91.0, fuel_consumption: 5000, distance: 10000, total_emissions: 1000, is_baseline: true },
            { route_id: 'R002', ship_id: 'S002', vessel_type: 'BulkCarrier', fuel_type: 'LNG', year: 2024, ghg_intensity: 88.0, fuel_consumption: 4800, distance: 9800, total_emissions: 950, is_baseline: false },
            { route_id: 'R003', ship_id: 'S003', vessel_type: 'Tanker', fuel_type: 'MGO', year: 2024, ghg_intensity: 93.5, fuel_consumption: 5100, distance: 10200, total_emissions: 1100, is_baseline: false },
            { route_id: 'R004', ship_id: 'S004', vessel_type: 'RoRo', fuel_type: 'HFO', year: 2025, ghg_intensity: 89.2, fuel_consumption: 4900, distance: 9700, total_emissions: 980, is_baseline: false },
            { route_id: 'R005', ship_id: 'S005', vessel_type: 'Container', fuel_type: 'LNG', year: 2025, ghg_intensity: 90.5, fuel_consumption: 4950, distance: 9900, total_emissions: 990, is_baseline: false },
        ] });
}
main().finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map
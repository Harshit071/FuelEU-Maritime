export type UUID = string;

export type Route = {
  id: number;
  routeId: string;
  shipId?: string;
  vesselType: string;
  fuelType: string;
  year: number;
  ghgIntensity: number; // gCO2e/MJ
  fuelConsumption: number; // tonnes
  distance: number; // km
  totalEmissions: number; // tonnes
  isBaseline: boolean;
};

export type ShipCompliance = {
  id: number;
  shipId: string;
  year: number;
  cb_gco2eq: number;
};

export type BankEntry = {
  id: number;
  shipId: string;
  year: number;
  amount_gco2eq: number;
};

export type Pool = {
  id: number;
  year: number;
  createdAt: Date;
};

export type PoolMember = {
  id: number;
  poolId: number;
  shipId: string;
  cb_before: number;
  cb_after: number | null;
};

export const TARGET_INTENSITY_2025 = 89.3368; // gCO2e/MJ
export const MJ_PER_TONNE = 41000; // MJ/t estimate

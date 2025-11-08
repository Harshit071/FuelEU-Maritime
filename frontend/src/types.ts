export type Route = {
  id: number;
  routeId: string;
  shipId: string;
  vesselType: string;
  fuelType: string;
  year: number;
  ghgIntensity: number;
  fuelConsumption: number;
  distance: number;
  totalEmissions: number;
  isBaseline: boolean;
};

export type ComparisonData = {
  routeId: string;
  baseline: number;
  comparison: number;
  percentDiff: number;
  compliant: boolean;
};

export type ComparisonResponse = {
  baseline: string;
  baselineIntensity: number;
  data: ComparisonData[];
};

export type ComplianceCB = {
  shipId: string;
  year: number;
  cb_before: number;
};

export type AdjustedCB = {
  shipId: string;
  year: number;
  cb_before: number;
  applied: number;
  cb_after: number;
};

export type BankRecord = {
  id: number;
  shipId: string;
  year: number;
  amount_gco2eq: number;
};

export type PoolMember = {
  shipId: string;
  cb_before: number;
  cb_after: number;
};

export type Pool = {
  id: number;
  year: number;
  members: PoolMember[];
};

export const TARGET_INTENSITY_2025 = 89.3368;


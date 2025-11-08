import axios from 'axios';
import type { Route, ComparisonResponse, ComplianceCB, AdjustedCB, BankRecord, Pool } from './types';

const API_BASE = '/api';

export const api = {
  // Routes
  getRoutes: async (filters?: { vesselType?: string; fuelType?: string; year?: number }): Promise<Route[]> => {
    const params = new URLSearchParams();
    if (filters?.vesselType) params.append('vesselType', filters.vesselType);
    if (filters?.fuelType) params.append('fuelType', filters.fuelType);
    if (filters?.year) params.append('year', filters.year.toString());
    
    const response = await axios.get(`${API_BASE}/routes?${params.toString()}`);
    return response.data;
  },

  setBaseline: async (routeId: number): Promise<void> => {
    await axios.post(`${API_BASE}/routes/${routeId}/baseline`);
  },

  getComparison: async (): Promise<ComparisonResponse> => {
    const response = await axios.get(`${API_BASE}/routes/comparison`);
    return response.data;
  },

  // Compliance
  getCB: async (shipId: string, year?: number): Promise<ComplianceCB> => {
    const params = new URLSearchParams();
    params.append('shipId', shipId);
    if (year) params.append('year', year.toString());
    
    const response = await axios.get(`${API_BASE}/compliance/cb?${params.toString()}`);
    return response.data;
  },

  getAdjustedCB: async (shipId?: string, year?: number): Promise<AdjustedCB | AdjustedCB[]> => {
    const params = new URLSearchParams();
    if (shipId) params.append('shipId', shipId);
    if (year) params.append('year', year.toString());
    
    const response = await axios.get(`${API_BASE}/compliance/adjusted-cb?${params.toString()}`);
    return response.data;
  },

  // Banking
  getBankRecords: async (shipId?: string, year?: number): Promise<BankRecord[]> => {
    const params = new URLSearchParams();
    if (shipId) params.append('shipId', shipId);
    if (year) params.append('year', year.toString());
    
    const response = await axios.get(`${API_BASE}/banking/records?${params.toString()}`);
    return response.data;
  },

  bankCB: async (shipId: string, year?: number): Promise<any> => {
    const response = await axios.post(`${API_BASE}/banking/bank`, { shipId, year: year || 2025 });
    return response.data;
  },

  applyBanked: async (shipId: string, amount: number, year?: number): Promise<any> => {
    const response = await axios.post(`${API_BASE}/banking/apply`, {
      shipId,
      amount,
      year: year || 2025
    });
    return response.data;
  },

  // Pools
  createPool: async (members: { shipId: string }[], year?: number): Promise<Pool> => {
    const response = await axios.post(`${API_BASE}/pools`, {
      members,
      year: year || 2025
    });
    return response.data;
  },
};


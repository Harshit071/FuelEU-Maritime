import { useState, useEffect } from 'react';
import { api } from '../api';
import type { AdjustedCB, BankRecord } from '../types';

export default function BankingTab() {
  const [shipId, setShipId] = useState('S001');
  const [year, setYear] = useState(2025);
  const [cb, setCb] = useState<AdjustedCB | null>(null);
  const [records, setRecords] = useState<BankRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [applyAmount, setApplyAmount] = useState('');

  useEffect(() => {
    loadData();
  }, [shipId, year]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [cbData, recordsData] = await Promise.all([
        api.getAdjustedCB(shipId, year) as Promise<AdjustedCB>,
        api.getBankRecords(shipId, year),
      ]);
      setCb(cbData);
      setRecords(recordsData);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleComputeCB = async () => {
    try {
      setLoading(true);
      setError(null);
      await api.getCB(shipId, year);
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to compute CB');
    } finally {
      setLoading(false);
    }
  };

  const handleBank = async () => {
    try {
      setLoading(true);
      setError(null);
      await api.bankCB(shipId, year);
      await loadData();
      alert('CB banked successfully');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to bank CB');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async () => {
    try {
      const amount = Number(applyAmount);
      if (amount <= 0) {
        setError('Amount must be positive');
        return;
      }
      setLoading(true);
      setError(null);
      await api.applyBanked(shipId, amount, year);
      await loadData();
      setApplyAmount('');
      alert('Banked surplus applied successfully');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to apply banked surplus');
    } finally {
      setLoading(false);
    }
  };

  const availableBanked = records.reduce((sum, r) => sum + r.amount_gco2eq, 0);
  const canBank = cb && cb.cb_after > 0;
  const canApply = availableBanked > 0;

  return (
    <div>
      <h2 className="text-xl font-semibold mb-6">Banking (Fuel EU Article 20)</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Ship ID
          </label>
          <input
            type="text"
            value={shipId}
            onChange={(e) => setShipId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Year
          </label>
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
      </div>

      <div className="mb-6">
        <button
          onClick={handleComputeCB}
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
        >
          Compute CB
        </button>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md text-red-700">
          {error}
        </div>
      )}

      {cb && (
        <div className="mb-6">
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <h3 className="text-lg font-medium mb-4">Compliance Balance</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-gray-500">CB Before</p>
                <p className="text-2xl font-semibold">{cb.cb_before.toFixed(2)} gCO2eq</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Applied</p>
                <p className="text-2xl font-semibold">{cb.applied.toFixed(2)} gCO2eq</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">CB After</p>
                <p className={`text-2xl font-semibold ${cb.cb_after >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {cb.cb_after.toFixed(2)} gCO2eq
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-medium mb-4">Bank Positive CB</h3>
          <p className="text-sm text-gray-600 mb-4">
            Bank available positive CB for future use.
          </p>
          <button
            onClick={handleBank}
            disabled={loading || !canBank}
            className="w-full px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Bank CB
          </button>
          {!canBank && cb && (
            <p className="mt-2 text-sm text-red-600">CB must be positive to bank</p>
          )}
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-medium mb-4">Apply Banked Surplus</h3>
          <p className="text-sm text-gray-600 mb-4">
            Available banked: {availableBanked.toFixed(2)} gCO2eq
          </p>
          <div className="mb-4">
            <input
              type="number"
              value={applyAmount}
              onChange={(e) => setApplyAmount(e.target.value)}
              placeholder="Amount to apply"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <button
            onClick={handleApply}
            disabled={loading || !canApply || !applyAmount}
            className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Apply Banked
          </button>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-medium mb-4">Banking Records</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 bg-white shadow-sm rounded-lg">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ship ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Year
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount (gCO2eq)
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-4 text-center text-sm text-gray-500">
                    No banking records
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={record.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {record.shipId}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {record.year}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {record.amount_gco2eq.toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


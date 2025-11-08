import { useState, useEffect } from 'react';
import { api } from '../api';
import type { AdjustedCB, Pool } from '../types';

export default function PoolingTab() {
  const [year, setYear] = useState(2025);
  const [ships, setShips] = useState<AdjustedCB[]>([]);
  const [selectedShips, setSelectedShips] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pools, setPools] = useState<Pool[]>([]);

  useEffect(() => {
    loadShips();
  }, [year]);

  const loadShips = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getAdjustedCB(undefined, year) as AdjustedCB[];
      setShips(data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load ships');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleShip = (shipId: string) => {
    const newSelected = new Set(selectedShips);
    if (newSelected.has(shipId)) {
      newSelected.delete(shipId);
    } else {
      newSelected.add(shipId);
    }
    setSelectedShips(newSelected);
  };

  const handleCreatePool = async () => {
    try {
      if (selectedShips.size === 0) {
        setError('Please select at least one ship');
        return;
      }

      setLoading(true);
      setError(null);
      const members = Array.from(selectedShips).map(shipId => ({ shipId }));
      const pool = await api.createPool(members, year);
      setPools([pool, ...pools]);
      setSelectedShips(new Set());
      alert('Pool created successfully');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create pool');
    } finally {
      setLoading(false);
    }
  };

  const selectedShipsData = ships.filter(s => selectedShips.has(s.shipId));
  const poolSum = selectedShipsData.reduce((sum, s) => sum + s.cb_after, 0);
  const isValidPool = poolSum >= 0 && selectedShips.size > 0;

  // Validate rules - backend handles validation, frontend just checks pool sum
  const canCreatePool = isValidPool;

  return (
    <div>
      <h2 className="text-xl font-semibold mb-6">Pooling (Fuel EU Article 21)</h2>

      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Year
        </label>
        <input
          type="number"
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="w-full max-w-xs px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
        />
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md text-red-700">
          {error}
        </div>
      )}

      <div className="mb-6">
        <h3 className="text-lg font-medium mb-4">Select Ships for Pooling</h3>
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="mb-4">
            <p className="text-sm text-gray-600 mb-2">
              Selected: {selectedShips.size} ship(s) | Pool Sum: 
              <span className={`font-semibold ml-1 ${poolSum >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {poolSum.toFixed(2)} gCO2eq
              </span>
            </p>
            {!isValidPool && selectedShips.size > 0 && (
              <p className="text-sm text-red-600">Pool sum must be &gt;= 0</p>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Select
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ship ID
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    CB After (gCO2eq)
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {ships.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-4 text-center text-sm text-gray-500">
                      No ships available. Please compute CB first.
                    </td>
                  </tr>
                ) : (
                  ships.map((ship) => (
                    <tr key={ship.shipId} className={selectedShips.has(ship.shipId) ? 'bg-blue-50' : ''}>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={selectedShips.has(ship.shipId)}
                          onChange={() => handleToggleShip(ship.shipId)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {ship.shipId}
                      </td>
                      <td className={`px-4 py-4 whitespace-nowrap text-sm font-medium ${
                        ship.cb_after >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {ship.cb_after.toFixed(2)}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm">
                        {ship.cb_after >= 0 ? (
                          <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded">
                            Surplus
                          </span>
                        ) : (
                          <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded">
                            Deficit
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-4">
            <button
              onClick={handleCreatePool}
              disabled={loading || !canCreatePool}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Create Pool
            </button>
          </div>
        </div>
      </div>

      {pools.length > 0 && (
        <div>
          <h3 className="text-lg font-medium mb-4">Created Pools</h3>
          <div className="space-y-4">
            {pools.map((pool) => (
              <div key={pool.id} className="bg-white p-6 rounded-lg shadow-sm border">
                <div className="mb-4">
                  <h4 className="font-medium">Pool #{pool.id} - Year {pool.year}</h4>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Ship ID
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          CB Before
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          CB After
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Change
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {pool.members.map((member, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {member.shipId}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                            {member.cb_before.toFixed(2)}
                          </td>
                          <td className={`px-4 py-4 whitespace-nowrap text-sm font-medium ${
                            member.cb_after >= 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {member.cb_after.toFixed(2)}
                          </td>
                          <td className={`px-4 py-4 whitespace-nowrap text-sm ${
                            member.cb_after > member.cb_before ? 'text-green-600' : 
                            member.cb_after < member.cb_before ? 'text-red-600' : 'text-gray-500'
                          }`}>
                            {member.cb_after > member.cb_before ? '+' : ''}
                            {(member.cb_after - member.cb_before).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


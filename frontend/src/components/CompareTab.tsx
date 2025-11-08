import { useState, useEffect } from 'react';
import { api } from '../api';
import { TARGET_INTENSITY_2025 } from '../types';
import type { ComparisonResponse } from '../types';

export default function CompareTab() {
  const [data, setData] = useState<ComparisonResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadComparison();
  }, []);

  const loadComparison = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await api.getComparison();
      setData(result);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load comparison data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-md text-red-700">
        {error}
      </div>
    );
  }

  if (!data || data.data.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No comparison data available. Please set a baseline route first.
      </div>
    );
  }

  const maxIntensity = Math.max(
    data.baselineIntensity,
    ...data.data.map(d => d.comparison)
  );

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-xl font-semibold mb-2">Route Comparison</h2>
        <p className="text-sm text-gray-600">
          Baseline: <span className="font-medium">{data.baseline}</span> | Target: {TARGET_INTENSITY_2025} gCO2e/MJ
        </p>
      </div>

      <div className="mb-8">
        <h3 className="text-lg font-medium mb-4">Chart Comparison</h3>
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm font-medium text-gray-700">Baseline: {data.baseline}</span>
                <span className="text-sm text-gray-500">{data.baselineIntensity.toFixed(2)} gCO2e/MJ</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-6">
                <div
                  className="bg-blue-600 h-6 rounded-full flex items-center justify-center text-white text-xs font-medium"
                  style={{ width: `${(data.baselineIntensity / maxIntensity) * 100}%` }}
                >
                  {data.baselineIntensity.toFixed(2)}
                </div>
              </div>
            </div>

            {data.data.map((item) => (
              <div key={item.routeId}>
                <div className="flex justify-between mb-1">
                  <span className="text-sm font-medium text-gray-700">{item.routeId}</span>
                  <span className="text-sm text-gray-500">{item.comparison.toFixed(2)} gCO2e/MJ</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-6">
                  <div
                    className={`h-6 rounded-full flex items-center justify-center text-white text-xs font-medium ${
                      item.compliant ? 'bg-green-600' : 'bg-red-600'
                    }`}
                    style={{ width: `${(item.comparison / maxIntensity) * 100}%` }}
                  >
                    {item.comparison.toFixed(2)}
                  </div>
                </div>
              </div>
            ))}

            <div className="mt-4 pt-4 border-t">
              <div className="flex justify-between mb-1">
                <span className="text-sm font-medium text-gray-700">Target</span>
                <span className="text-sm text-gray-500">{TARGET_INTENSITY_2025} gCO2e/MJ</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-6">
                <div
                  className="bg-yellow-500 h-6 rounded-full flex items-center justify-center text-white text-xs font-medium"
                  style={{ width: `${(TARGET_INTENSITY_2025 / maxIntensity) * 100}%` }}
                >
                  {TARGET_INTENSITY_2025}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-medium mb-4">Comparison Table</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 bg-white shadow-sm rounded-lg">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Route ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Baseline Intensity
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Comparison Intensity
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  % Difference
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Compliant
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {data.data.map((item) => (
                <tr key={item.routeId}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {item.routeId}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {item.baseline.toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {item.comparison.toFixed(2)}
                  </td>
                  <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${
                    item.percentDiff > 0 ? 'text-red-600' : 'text-green-600'
                  }`}>
                    {item.percentDiff > 0 ? '+' : ''}{item.percentDiff.toFixed(2)}%
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {item.compliant ? (
                      <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded">
                        ✓ Compliant
                      </span>
                    ) : (
                      <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded">
                        ✗ Non-Compliant
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}


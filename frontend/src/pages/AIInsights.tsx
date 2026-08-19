import React, { useState } from 'react';
import api from '../services/api';
import { useQuery } from '@tanstack/react-query';

export const AIInsights: React.FC = () => {
  const [farmId] = useState<number>(1); // Hardcoded for simplicity, usually from context

  const { data: anomaliesData } = useQuery({
    queryKey: ['anomalies', farmId],
    queryFn: async () => {
      const res = await api.get(`/ai/anomalies?farmId=${farmId}`);
      return res.data.data;
    }
  });

  const { data: recommendationsData } = useQuery({
    queryKey: ['recommendations', farmId],
    queryFn: async () => {
      const res = await api.get(`/ai/recommendations?farmId=${farmId}`);
      return res.data.data;
    }
  });

  const { data: briefingData } = useQuery({
    queryKey: ['briefing', farmId],
    queryFn: async () => {
      const res = await api.get(`/ai/briefing?farmId=${farmId}`);
      return res.data.data;
    }
  });

  const { data: profitForecastData } = useQuery({
    queryKey: ['profitForecast', farmId],
    queryFn: async () => {
      const res = await api.get(`/ai/profit-forecast?farmId=${farmId}`);
      return res.data.data;
    }
  });

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#17201A]">PashuMitra AI Insights</h2>
          <p className="text-xs text-[#647067]">Intelligent dairy analytics, risk profiling, and forecasts</p>
        </div>
      </div>

      {/* Briefing */}
      <div className="bg-white rounded-lg shadow-sm p-6 border mb-6">
        <h2 className="text-xl font-semibold mb-4 text-blue-700">Daily Farm Briefing</h2>
        {briefingData ? (
          <div>
            <p className="text-lg font-medium">{briefingData.greeting}</p>
            <p className="mt-2 text-gray-700">{briefingData.overview}</p>
            <ul className="mt-4 list-disc pl-5">
              {briefingData.alerts?.map((alert: string, i: number) => (
                 <li key={i} className="text-red-600">{alert}</li>
              ))}
            </ul>
            <p className="mt-4 font-semibold text-green-700">{briefingData.financial}</p>
          </div>
        ) : <p>Loading briefing...</p>}
      </div>

      {/* Profit Forecast */}
      <div className="bg-white rounded-lg shadow-sm p-6 border mb-6">
        <h2 className="text-xl font-semibold mb-4 text-green-700">Profit Forecast (30 Days)</h2>
        {profitForecastData ? (
           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 border rounded bg-gray-50">
                 <p className="text-sm text-gray-500">Current Profit (30 Days)</p>
                 <p className="text-xl font-bold">₹{profitForecastData.currentProfit}</p>
              </div>
              <div className="p-4 border rounded bg-gray-50">
                 <p className="text-sm text-gray-500">Projected Profit</p>
                 <p className="text-xl font-bold text-blue-600">₹{profitForecastData.projected30DayProfit}</p>
              </div>
              <div className="p-4 border rounded bg-gray-50">
                 <p className="text-sm text-gray-500">Expected Change</p>
                 <p className={`text-xl font-bold ${profitForecastData.expectedChangePercent >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                   {profitForecastData.expectedChangePercent > 0 ? '+' : ''}{profitForecastData.expectedChangePercent}%
                 </p>
              </div>
           </div>
        ) : <p>Loading profit forecast...</p>}
      </div>

      {/* Recommendations */}
      <div className="bg-white rounded-lg shadow-sm p-6 border mb-6">
        <h2 className="text-xl font-semibold mb-4 text-orange-700">AI Recommendations</h2>
        {recommendationsData?.length > 0 ? (
          <div className="space-y-4">
            {recommendationsData.map((rec: any) => (
              <div key={rec.id} className="border p-4 rounded-lg flex flex-col sm:flex-row justify-between items-start">
                <div>
                  <span className={`px-2 py-1 text-xs font-bold rounded mr-2 ${rec.priority === 'CRITICAL' ? 'bg-red-200 text-red-800' : rec.priority === 'HIGH' ? 'bg-orange-200 text-orange-800' : 'bg-yellow-200 text-yellow-800'}`}>
                    {rec.priority}
                  </span>
                  <span className="font-semibold text-lg">{rec.title}</span>
                  <p className="mt-2 text-gray-700">{rec.reason}</p>
                  <p className="mt-2 font-medium text-blue-800">Action: {rec.recommendedAction}</p>
                </div>
              </div>
            ))}
          </div>
        ) : <p className="text-gray-500">No new recommendations today.</p>}
      </div>

      {/* Anomalies */}
      <div className="bg-white rounded-lg shadow-sm p-6 border">
        <h2 className="text-xl font-semibold mb-4 text-red-700">Production Anomalies</h2>
        {anomaliesData?.length > 0 ? (
          <table className="min-w-full">
            <thead>
              <tr className="bg-gray-50 border-b">
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">Animal</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">Type</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">Expected</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">Actual</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">Deviation</th>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">Severity</th>
              </tr>
            </thead>
            <tbody>
              {anomaliesData.map((ano: any, idx: number) => (
                <tr key={idx} className="border-b">
                  <td className="px-4 py-2 font-medium">{ano.tagNumber}</td>
                  <td className="px-4 py-2">{ano.type}</td>
                  <td className="px-4 py-2">{ano.expectedValue}</td>
                  <td className="px-4 py-2 text-red-600 font-medium">{ano.actualValue}</td>
                  <td className="px-4 py-2 text-red-600">{ano.deviationPercent}%</td>
                  <td className="px-4 py-2">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${ano.severity === 'HIGH' ? 'bg-red-200 text-red-800' : 'bg-orange-200 text-orange-800'}`}>{ano.severity}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="text-gray-500">No anomalies detected.</p>}
      </div>
    </div>
  );
};

export default AIInsights;

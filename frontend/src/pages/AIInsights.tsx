import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { farmService } from '../services/farmService';
import { Farm } from '../types';
import { formatCurrency } from '../utils/formatters';
import { EmptyState } from '../components/EmptyState';
import { SkeletonCard } from '../components/Skeletons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Sparkles, Sliders, FileText, Building2, Check, X, Eye } from 'lucide-react';

export const AIInsights: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [farms, setFarms] = useState<Farm[]>([]);
  const [farmsLoading, setFarmsLoading] = useState(true);
  const [farmId, setFarmId] = useState<number | null>(null);

  // What-If Simulator State
  const [simParams, setSimParams] = useState({
    milkProductionChangePercent: 10,
    milkPriceChangePerLiter: 2,
    feedCostChangePercent: -5,
    feedConsumptionChangePercent: 0,
    sellAnimalsCount: 0,
    addAnimalsCount: 2,
  });
  const [simResult, setSimResult] = useState<any>(null);
  const [simLoading, setSimLoading] = useState(false);

  // Executive Report State
  const [reportSummary, setReportSummary] = useState<string | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  useEffect(() => {
    const loadFarms = async () => {
      try {
        const res = await farmService.getFarms();
        if (res.success && Array.isArray(res.data)) {
          setFarms(res.data);
          if (res.data.length > 0) {
            setFarmId(res.data[0].id);
          }
        }
      } catch (err) {
        console.error('Error loading farms:', err);
      } finally {
        setFarmsLoading(false);
      }
    };
    loadFarms();
  }, []);

  const { data: anomaliesData } = useQuery({
    queryKey: ['anomalies', farmId],
    enabled: !!farmId,
    queryFn: async () => {
      const res = await api.get(`/ai/anomalies?farmId=${farmId}`);
      return res.data.data;
    },
  });

  const { data: recommendationsData } = useQuery({
    queryKey: ['recommendations', farmId],
    enabled: !!farmId,
    queryFn: async () => {
      const res = await api.get(`/ai/recommendations?farmId=${farmId}`);
      return res.data.data;
    },
  });

  const { data: briefingData } = useQuery({
    queryKey: ['briefing', farmId],
    enabled: !!farmId,
    queryFn: async () => {
      const res = await api.get(`/ai/briefing?farmId=${farmId}`);
      return res.data.data;
    },
  });

  const { data: profitForecastData } = useQuery({
    queryKey: ['profitForecast', farmId],
    enabled: !!farmId,
    queryFn: async () => {
      const res = await api.get(`/ai/profit-forecast?farmId=${farmId}`);
      return res.data.data;
    },
  });

  const handleRecommendationStatus = async (id: number, status: 'ACKNOWLEDGED' | 'COMPLETED' | 'DISMISSED') => {
    try {
      await api.patch(`/ai/recommendations/${id}`, { status });
      queryClient.invalidateQueries({ queryKey: ['recommendations', farmId] });
    } catch (err) {
      console.error('Failed to update recommendation status:', err);
    }
  };

  const handleRunSimulation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!farmId) return;
    setSimLoading(true);
    try {
      const res = await api.post('/ai/simulation', { farmId, ...simParams });
      if (res.data?.success) setSimResult(res.data.data);
    } catch (err) {
      console.error('Simulation failed:', err);
    } finally {
      setSimLoading(false);
    }
  };

  const handleGenerateReport = async () => {
    if (!farmId) return;
    setReportLoading(true);
    try {
      const res = await api.post('/ai/report', { farmId });
      if (res.data?.success) setReportSummary(res.data.data.executiveSummary);
    } catch (err) {
      console.error('Report generation failed:', err);
    } finally {
      setReportLoading(false);
    }
  };

  if (farmsLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (farms.length === 0 || !farmId) {
    return (
      <EmptyState
        title="No Farms Available for AI Analysis"
        description="Register a farm first to unlock daily briefings, anomaly detection, profit forecasts, and scenario simulations."
        actionLabel="Go to Farms"
        onAction={() => navigate('/farms')}
        icon={<Building2 className="w-8 h-8" />}
      />
    );
  }

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#17201A]">PashuMitra AI Insights</h2>
          <p className="text-xs text-[#647067]">Intelligent dairy analytics, anomaly watchlists, forecasts & What-If simulator</p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={farmId}
            onChange={(e) => {
              setFarmId(parseInt(e.target.value, 10));
              setSimResult(null);
              setReportSummary(null);
            }}
            className="px-3.5 py-2 bg-white border border-[#DDE5DE] rounded-xl text-xs font-bold text-[#17201A] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
          >
            {farms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.district})
              </option>
            ))}
          </select>

          <button
            onClick={handleGenerateReport}
            disabled={reportLoading}
            className="px-4 py-2 bg-[#15803D] hover:bg-[#166534] text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-xs disabled:opacity-50"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{reportLoading ? 'Generating...' : 'AI Executive Report'}</span>
          </button>
        </div>
      </div>

      {/* Executive Summary Report Modal/Banner */}
      {reportSummary && (
        <div className="bg-white rounded-2xl p-6 border border-[#DCFCE7] shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[#15803D] font-bold text-sm">
              <Sparkles className="w-4 h-4" />
              <span>AI Executive Farm Report</span>
            </div>
            <button onClick={() => setReportSummary(null)} className="text-xs text-[#647067] hover:text-[#17201A]">
              Close
            </button>
          </div>
          <pre className="whitespace-pre-wrap text-xs text-[#17201A] bg-[#F6F8F5] p-4 rounded-xl border border-[#DDE5DE] font-sans leading-relaxed">
            {reportSummary}
          </pre>
        </div>
      )}

      {/* Daily Briefing */}
      <div className="bg-white rounded-2xl shadow-xs p-6 border border-[#DDE5DE]">
        <h3 className="text-base font-bold mb-3 text-[#15803D]">Daily Farm Briefing</h3>
        {briefingData ? (
          <div>
            <p className="text-base font-bold text-[#17201A]">{briefingData.greeting}</p>
            <p className="mt-1.5 text-sm text-[#647067]">{briefingData.overview}</p>
            <ul className="mt-3 list-disc pl-5 space-y-1 text-xs">
              {briefingData.alerts?.map((alert: string, i: number) => (
                <li key={i} className="text-rose-600 font-semibold">
                  {alert}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm font-bold text-[#15803D]">{briefingData.financial}</p>
          </div>
        ) : (
          <p className="text-xs text-[#647067]">Loading briefing...</p>
        )}
      </div>

      {/* Profit Forecast */}
      <div className="bg-white rounded-2xl shadow-xs p-6 border border-[#DDE5DE]">
        <h3 className="text-base font-bold mb-4 text-[#17201A]">Profit Forecast (30 Days)</h3>
        {profitForecastData ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 border border-[#DDE5DE] rounded-xl bg-[#F6F8F5]">
              <p className="text-xs text-[#647067] font-semibold">Current 30-Day Profit</p>
              <p className="text-xl font-black text-[#17201A] mt-1">{formatCurrency(profitForecastData.currentProfit)}</p>
            </div>
            <div className="p-4 border border-[#DDE5DE] rounded-xl bg-[#F6F8F5]">
              <p className="text-xs text-[#647067] font-semibold">Projected 7-Day Profit</p>
              <p className="text-xl font-black text-[#15803D] mt-1">{formatCurrency(profitForecastData.projected7DayProfit)}</p>
            </div>
            <div className="p-4 border border-[#DDE5DE] rounded-xl bg-[#F6F8F5]">
              <p className="text-xs text-[#647067] font-semibold">Projected 30-Day Profit</p>
              <p className="text-xl font-black text-blue-600 mt-1">{formatCurrency(profitForecastData.projected30DayProfit)}</p>
            </div>
            <div className="p-4 border border-[#DDE5DE] rounded-xl bg-[#F6F8F5]">
              <p className="text-xs text-[#647067] font-semibold">Expected Change</p>
              <p
                className={`text-xl font-black mt-1 ${
                  profitForecastData.expectedChangePercent >= 0 ? 'text-[#15803D]' : 'text-rose-600'
                }`}
              >
                {profitForecastData.expectedChangePercent > 0 ? '+' : ''}
                {profitForecastData.expectedChangePercent}%
              </p>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#647067]">Loading profit forecast...</p>
        )}
      </div>

      {/* What-If Farm Simulator */}
      <div className="bg-white rounded-2xl shadow-xs p-6 border border-[#DDE5DE] space-y-4">
        <div className="flex items-center gap-2">
          <Sliders className="w-5 h-5 text-[#15803D]" />
          <div>
            <h3 className="text-base font-bold text-[#17201A]">What-If Farm Profit Simulator</h3>
            <p className="text-xs text-[#647067]">Model herd size, milk yield, price, and feed cost changes without altering farm data</p>
          </div>
        </div>

        <form onSubmit={handleRunSimulation} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-bold text-[#647067] mb-1">Milk Yield (%)</label>
            <input
              type="number"
              value={simParams.milkProductionChangePercent}
              onChange={(e) => setSimParams({ ...simParams, milkProductionChangePercent: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#647067] mb-1">Milk Price (₹/L Δ)</label>
            <input
              type="number"
              value={simParams.milkPriceChangePerLiter}
              onChange={(e) => setSimParams({ ...simParams, milkPriceChangePerLiter: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#647067] mb-1">Feed Cost (%)</label>
            <input
              type="number"
              value={simParams.feedCostChangePercent}
              onChange={(e) => setSimParams({ ...simParams, feedCostChangePercent: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#647067] mb-1">Add Animals</label>
            <input
              type="number"
              min={0}
              value={simParams.addAnimalsCount}
              onChange={(e) => setSimParams({ ...simParams, addAnimalsCount: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#647067] mb-1">Sell Animals</label>
            <input
              type="number"
              min={0}
              value={simParams.sellAnimalsCount}
              onChange={(e) => setSimParams({ ...simParams, sellAnimalsCount: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={simLoading}
            className="px-4 py-2 bg-[#15803D] hover:bg-[#166534] text-white font-bold rounded-xl text-xs shadow-xs disabled:opacity-50"
          >
            {simLoading ? 'Simulating...' : 'Run Simulation'}
          </button>
        </form>

        {simResult && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-[#DDE5DE]">
            <div className="p-4 rounded-xl bg-[#F6F8F5] border border-[#DDE5DE]">
              <p className="text-xs text-[#647067]">Simulated 30-Day Revenue</p>
              <p className="text-lg font-black text-[#17201A]">{formatCurrency(simResult.simulatedRevenue)}</p>
              <p className="text-[11px] text-[#647067]">Current: {formatCurrency(simResult.currentRevenue)}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#F6F8F5] border border-[#DDE5DE]">
              <p className="text-xs text-[#647067]">Simulated 30-Day Expenses</p>
              <p className="text-lg font-black text-rose-600">{formatCurrency(simResult.simulatedExpenses)}</p>
              <p className="text-[11px] text-[#647067]">Current: {formatCurrency(simResult.currentExpenses)}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7]">
              <p className="text-xs text-[#15803D] font-bold">Simulated Profit Impact</p>
              <p className="text-lg font-black text-[#15803D]">
                {formatCurrency(simResult.simulatedProfit)} ({simResult.profitDifference >= 0 ? '+' : ''}
                {formatCurrency(simResult.profitDifference)})
              </p>
              <p className="text-[11px] text-[#15803D]">
                {simResult.profitChangePercent >= 0 ? '+' : ''}
                {simResult.profitChangePercent}% change
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Recommendations */}
      <div className="bg-white rounded-2xl shadow-xs p-6 border border-[#DDE5DE]">
        <h3 className="text-base font-bold mb-4 text-[#17201A]">AI Recommendations</h3>
        {recommendationsData?.length > 0 ? (
          <div className="space-y-3">
            {recommendationsData.map((rec: any) => (
              <div
                key={rec.id}
                className="border border-[#DDE5DE] p-4 rounded-xl flex flex-col sm:flex-row justify-between items-start gap-4 bg-[#FAFBF9]"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                        rec.priority === 'CRITICAL'
                          ? 'bg-rose-100 text-rose-800'
                          : rec.priority === 'HIGH'
                          ? 'bg-orange-100 text-orange-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {rec.priority}
                    </span>
                    <span className="font-bold text-sm text-[#17201A]">{rec.title}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-[#DDE5DE] text-[#647067] font-semibold">
                      {rec.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#647067]">{rec.reason}</p>
                  <p className="text-xs font-semibold text-[#15803D]">Action: {rec.recommendedAction}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {rec.status === 'NEW' && (
                    <button
                      onClick={() => handleRecommendationStatus(rec.id, 'ACKNOWLEDGED')}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#DDE5DE] text-xs font-semibold text-[#17201A] hover:bg-slate-50 flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> Ack
                    </button>
                  )}
                  <button
                    onClick={() => handleRecommendationStatus(rec.id, 'COMPLETED')}
                    className="px-2.5 py-1.5 rounded-lg bg-[#F0FDF4] border border-[#DCFCE7] text-xs font-semibold text-[#15803D] hover:bg-emerald-100 flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> Done
                  </button>
                  <button
                    onClick={() => handleRecommendationStatus(rec.id, 'DISMISSED')}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100 flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" /> Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#647067]">No active recommendations today.</p>
        )}
      </div>

      {/* Anomalies */}
      <div className="bg-white rounded-2xl shadow-xs p-6 border border-[#DDE5DE]">
        <h3 className="text-base font-bold mb-4 text-[#17201A]">Production & Feed Anomalies</h3>
        {anomaliesData?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-xs">
              <thead>
                <tr className="bg-[#F6F8F5] border-b border-[#DDE5DE]">
                  <th className="px-4 py-2.5 text-left font-bold text-[#647067] uppercase">Animal</th>
                  <th className="px-4 py-2.5 text-left font-bold text-[#647067] uppercase">Type</th>
                  <th className="px-4 py-2.5 text-left font-bold text-[#647067] uppercase">Expected</th>
                  <th className="px-4 py-2.5 text-left font-bold text-[#647067] uppercase">Actual</th>
                  <th className="px-4 py-2.5 text-left font-bold text-[#647067] uppercase">Deviation</th>
                  <th className="px-4 py-2.5 text-left font-bold text-[#647067] uppercase">Severity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE5DE]">
                {anomaliesData.map((ano: any, idx: number) => (
                  <tr key={idx}>
                    <td className="px-4 py-2.5 font-bold text-[#17201A]">{ano.tagNumber}</td>
                    <td className="px-4 py-2.5">{ano.type}</td>
                    <td className="px-4 py-2.5">{ano.expectedValue}</td>
                    <td className="px-4 py-2.5 text-rose-600 font-bold">{ano.actualValue}</td>
                    <td className="px-4 py-2.5 text-rose-600 font-semibold">{ano.deviationPercent}%</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          ano.severity === 'HIGH' ? 'bg-rose-100 text-rose-800' : 'bg-orange-100 text-orange-800'
                        }`}
                      >
                        {ano.severity}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-[#647067]">No anomalies detected.</p>
        )}
      </div>
    </div>
  );
};

export default AIInsights;

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { reportService } from '../services/reportService';
import { exportToCSV, formatDate, formatCurrency } from '../utils/formatters';
import { exportToPDF } from '../utils/pdfExport';
import api from '../services/api';
import {
  FileBarChart,
  Download,
  FileText,
  Calendar,
  Sparkles,
  Milk,
  Receipt,
} from 'lucide-react';

export const Reports: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'ai' ? 'ai' : 'reports';
  const [activeTab, setActiveTab] = useState<'reports' | 'ai'>(initialTab);

  const [range, setRange] = useState('monthly');
  const [reportType, setReportType] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [data, setData] = useState<any>(null);
  const [aiInsights, setAiInsights] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await reportService.getReports({
        range,
        type: reportType,
        startDate: range === 'custom' ? startDate : undefined,
        endDate: range === 'custom' ? endDate : undefined,
      });
      if (res.success) setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAiInsights = async () => {
    try {
      const res = await api.get('/ai/insights');
      if (res.data?.success) setAiInsights(res.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchReport();
    fetchAiInsights();
  }, [range, reportType]);

  const handleExportCSV = (moduleName: string, rows: any[]) => {
    if (!rows || rows.length === 0) return alert('No data to export');
    exportToCSV(`pashumitra_${moduleName}_report`, rows);
  };

  const handleExportPDF = (moduleName: string, headers: string[], rows: (string | number)[][]) => {
    if (!rows || rows.length === 0) return alert('No data to export');
    exportToPDF(`PashuMitra — Farm Management Report (${moduleName.toUpperCase()})`, headers, rows, `pashumitra_${moduleName}_report`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#17201A]">Reports & AI Decision Support</h2>
          <p className="text-xs text-[#647067]">Generate CSV/PDF exports and view automated AI watchlists</p>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-white border border-[#DDE5DE] p-1 rounded-xl shadow-xs">
          <button
            onClick={() => setActiveTab('reports')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
              activeTab === 'reports'
                ? 'bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7]'
                : 'text-[#647067] hover:text-[#17201A]'
            }`}
          >
            <FileBarChart className="w-4 h-4" />
            <span>Reports & Exports</span>
          </button>
          <button
            onClick={() => setActiveTab('ai')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
              activeTab === 'ai'
                ? 'bg-[#15803D] text-white shadow-xs'
                : 'text-[#647067] hover:text-[#17201A]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>AI Insights</span>
          </button>
        </div>
      </div>

      {activeTab === 'ai' ? (
        <div className="space-y-6">
          {/* AI Watchlist Banner */}
          <div className="bg-[#15803D] text-white rounded-3xl p-6 shadow-md space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-100 font-bold text-xs uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-emerald-300" />
                <span>Automated Farm Watchlists & Anomaly Detection</span>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/10 border border-white/20">
                AI Engine Active
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20">
                <p className="text-[11px] text-emerald-100 uppercase font-bold">Low Milk Output Watchlist</p>
                <p className="text-2xl font-black text-white mt-1">
                  {aiInsights?.lowProducersCount || 0} Cattle
                </p>
              </div>
              <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20">
                <p className="text-[11px] text-emerald-100 uppercase font-bold">Health Risk Alerts</p>
                <p className="text-2xl font-black text-rose-200 mt-1">
                  {aiInsights?.highRiskCount || 0} Alerts
                </p>
              </div>
              <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20">
                <p className="text-[11px] text-emerald-100 uppercase font-bold">Overdue Vaccinations</p>
                <p className="text-2xl font-black text-amber-200 mt-1">
                  {aiInsights?.overdueVaccinationsCount || 0} Tasks
                </p>
              </div>
            </div>
          </div>

          {/* AI Recommendations List */}
          <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs space-y-4">
            <h3 className="text-base font-bold text-[#17201A]">AI Priority Action Recommendations</h3>
            {!aiInsights?.recommendations || aiInsights.recommendations.length === 0 ? (
              <p className="text-xs text-[#647067] py-6 text-center">No current high-priority anomalies detected across farms.</p>
            ) : (
              <div className="space-y-3">
                {aiInsights.recommendations.map((rec: any, idx: number) => (
                  <div key={idx} className="p-4 bg-[#F0FDF4] border border-[#DCFCE7] rounded-xl flex items-start gap-3">
                    <Sparkles className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-xs text-[#17201A]">{rec.title}</h4>
                      <p className="text-xs text-[#647067] mt-0.5">{rec.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Controls Bar */}
          <div className="bg-white rounded-2xl p-4 border border-[#DDE5DE] shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-400" />
                <select
                  value={range}
                  onChange={(e) => setRange(e.target.value)}
                  className="px-3 py-2 bg-[#F6F8F5] border border-[#DDE5DE] text-[#17201A] rounded-xl text-xs font-semibold"
                >
                  <option value="weekly">Last 7 Days</option>
                  <option value="monthly">Last 30 Days</option>
                  <option value="yearly">Last 365 Days</option>
                  <option value="custom">Custom Range</option>
                </select>
              </div>

              {range === 'custom' && (
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="px-3 py-1.5 bg-[#F6F8F5] border border-[#DDE5DE] text-[#17201A] rounded-xl text-xs"
                  />
                  <span className="text-xs text-[#647067]">to</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="px-3 py-1.5 bg-[#F6F8F5] border border-[#DDE5DE] text-[#17201A] rounded-xl text-xs"
                  />
                </div>
              )}
            </div>

            <button
              onClick={fetchReport}
              className="px-4 py-2 bg-[#15803D] hover:bg-[#166534] text-white font-bold rounded-xl text-xs shadow-xs transition-colors"
            >
              Apply Filter
            </button>
          </div>

          {/* Module Report Cards */}
          {loading ? (
            <div className="py-20 text-center text-[#647067]">Generating report data...</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Milk Production Report */}
              <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7]">
                      <Milk className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-[#17201A]">Milk Production Report</h3>
                      <p className="text-xs text-[#647067]">{data?.milkRecords?.length || 0} records logged</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleExportCSV('milk', data?.milkRecords)}
                      className="px-3 py-1.5 bg-[#F6F8F5] hover:bg-slate-100 text-[#17201A] font-bold text-xs rounded-xl flex items-center gap-1.5 border border-[#DDE5DE]"
                    >
                      <Download className="w-3.5 h-3.5" /> CSV
                    </button>
                    <button
                      onClick={() =>
                        handleExportPDF(
                          'milk',
                          ['Tag', 'Date', 'Morning (L)', 'Evening (L)', 'Total (L)'],
                          (data?.milkRecords || []).map((m: any) => [m.animal?.tagNumber || 'N/A', formatDate(m.productionDate), m.morningLiters, m.eveningLiters, m.totalLiters])
                        )
                      }
                      className="px-3 py-1.5 bg-[#15803D] hover:bg-[#166534] text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-xs"
                    >
                      <FileText className="w-3.5 h-3.5" /> PDF
                    </button>
                  </div>
                </div>
              </div>

              {/* Expenses Report */}
              <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200">
                      <Receipt className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-[#17201A]">Expenses Report</h3>
                      <p className="text-xs text-[#647067]">{data?.expenseRecords?.length || 0} expense entries</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleExportCSV('expenses', data?.expenseRecords)}
                      className="px-3 py-1.5 bg-[#F6F8F5] hover:bg-slate-100 text-[#17201A] font-bold text-xs rounded-xl flex items-center gap-1.5 border border-[#DDE5DE]"
                    >
                      <Download className="w-3.5 h-3.5" /> CSV
                    </button>
                    <button
                      onClick={() =>
                        handleExportPDF(
                          'expenses',
                          ['Category', 'Date', 'Amount (₹)', 'Description'],
                          (data?.expenseRecords || []).map((e: any) => [e.category, formatDate(e.expenseDate), `₹${e.amount}`, e.description])
                        )
                      }
                      className="px-3 py-1.5 bg-[#15803D] hover:bg-[#166534] text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-xs"
                    >
                      <FileText className="w-3.5 h-3.5" /> PDF
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

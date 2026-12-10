import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { reportService } from '../services/reportService';
import { farmService } from '../services/farmService';
import { Farm } from '../types';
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
  Wheat,
  HeartPulse,
  Syringe,
  GitMerge,
  ShoppingCart,
  Users,
  Camera,
} from 'lucide-react';

interface AiInsightItem {
  id: string;
  animalId?: number;
  tagNumber?: string;
  type: 'MILK_FORECAST' | 'HEALTH_RISK' | 'VACCINATION_ALERT' | 'FEED_EFFICIENCY';
  title: string;
  message: string;
  severity: 'INFO' | 'WARNING' | 'HIGH';
}

export const Reports: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'ai' ? 'ai' : 'reports';
  const [activeTab, setActiveTab] = useState<'reports' | 'ai'>(initialTab);

  const [range, setRange] = useState('monthly');
  const [reportType, setReportType] = useState('all');
  const [farmId, setFarmId] = useState('');
  const [farms, setFarms] = useState<Farm[]>([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [data, setData] = useState<any>(null);
  const [aiInsights, setAiInsights] = useState<AiInsightItem[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await reportService.getReports({
        range,
        type: reportType,
        farmId: farmId ? parseInt(farmId, 10) : undefined,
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

  useEffect(() => {
    farmService.getFarms().then((res) => {
      if (res.success && Array.isArray(res.data)) setFarms(res.data);
    }).catch(() => {});
  }, []);

  const fetchAiInsights = async () => {
    try {
      const res = await api.get('/ai/insights');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setAiInsights(res.data.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchReport();
    fetchAiInsights();
  }, [range, reportType, farmId]);

  const handleExportCSV = (moduleName: string, rows: any[], mapper: (row: any) => Record<string, any>) => {
    if (!rows || rows.length === 0) return alert('No data to export');
    exportToCSV(`pashumitra_${moduleName}_report`, rows.map(mapper));
  };

  const handleExportPDF = (moduleName: string, headers: string[], rows: (string | number)[][]) => {
    if (!rows || rows.length === 0) return alert('No data to export');
    exportToPDF(
      `PashuMitra — Farm Management Report (${moduleName.toUpperCase()})`,
      headers,
      rows,
      `pashumitra_${moduleName}_report`
    );
  };

  const vaccinationAlertsCount = aiInsights.filter((i) => i.type === 'VACCINATION_ALERT').length;
  const healthRiskAlertsCount = aiInsights.filter((i) => i.type === 'HEALTH_RISK').length;
  const milkAlertsCount = aiInsights.filter((i) => i.type === 'MILK_FORECAST').length;

  const reportCards = [
    {
      key: 'milk',
      title: 'Milk Production Report',
      rows: data?.milk || [],
      unit: 'records logged',
      icon: Milk,
      iconClass: 'bg-[#F0FDF4] text-[#15803D] border-[#DCFCE7]',
      csvMapper: (m: any) => ({
        TagNumber: m.animal?.tagNumber || 'N/A',
        AnimalName: m.animal?.name || 'N/A',
        Date: formatDate(m.productionDate),
        MorningLiters: m.morningLiters,
        EveningLiters: m.eveningLiters,
        TotalLiters: m.totalLiters,
        Quality: m.quality,
      }),
      pdfHeaders: ['Tag', 'Date', 'Morning (L)', 'Evening (L)', 'Total (L)', 'Quality'],
      pdfMapper: (m: any) => [
        m.animal?.tagNumber || 'N/A',
        formatDate(m.productionDate),
        m.morningLiters,
        m.eveningLiters,
        m.totalLiters,
        m.quality,
      ],
    },
    {
      key: 'expenses',
      title: 'Expenses Report',
      rows: data?.expenses || [],
      unit: 'expense entries',
      icon: Receipt,
      iconClass: 'bg-rose-50 text-rose-700 border-rose-200',
      csvMapper: (e: any) => ({
        Farm: e.farm?.name || 'N/A',
        Category: e.category,
        Date: formatDate(e.expenseDate),
        AmountINR: e.amount,
        Description: e.description,
      }),
      pdfHeaders: ['Farm', 'Category', 'Date', 'Amount (INR)', 'Description'],
      pdfMapper: (e: any) => [
        e.farm?.name || 'N/A',
        e.category,
        formatDate(e.expenseDate),
        formatCurrency(e.amount),
        e.description,
      ],
    },
    {
      key: 'feed',
      title: 'Feed Consumption Report',
      rows: data?.feed || [],
      unit: 'feed logs',
      icon: Wheat,
      iconClass: 'bg-amber-50 text-amber-700 border-amber-200',
      csvMapper: (f: any) => ({
        TagNumber: f.animal?.tagNumber || 'N/A',
        Date: formatDate(f.feedDate),
        FeedType: f.feedType,
        QuantityKg: f.quantityKg,
        CostINR: f.cost,
      }),
      pdfHeaders: ['Tag', 'Date', 'Feed Type', 'Qty (Kg)', 'Cost (INR)'],
      pdfMapper: (f: any) => [
        f.animal?.tagNumber || 'N/A',
        formatDate(f.feedDate),
        f.feedType,
        f.quantityKg,
        formatCurrency(f.cost),
      ],
    },
    {
      key: 'health',
      title: 'Health & Treatment Report',
      rows: data?.health || [],
      unit: 'medical records',
      icon: HeartPulse,
      iconClass: 'bg-rose-50 text-rose-700 border-rose-200',
      csvMapper: (h: any) => ({
        TagNumber: h.animal?.tagNumber || 'N/A',
        Date: formatDate(h.recordDate),
        Condition: h.condition,
        Diagnosis: h.diagnosis,
        Treatment: h.treatment,
        Veterinarian: h.veterinarian,
      }),
      pdfHeaders: ['Tag', 'Date', 'Condition', 'Treatment', 'Veterinarian'],
      pdfMapper: (h: any) => [
        h.animal?.tagNumber || 'N/A',
        formatDate(h.recordDate),
        h.condition,
        h.treatment,
        h.veterinarian,
      ],
    },
    {
      key: 'vaccinations',
      title: 'Vaccinations Report',
      rows: data?.vaccinations || [],
      unit: 'immunizations',
      icon: Syringe,
      iconClass: 'bg-sky-50 text-sky-700 border-sky-200',
      csvMapper: (v: any) => ({
        TagNumber: v.animal?.tagNumber || 'N/A',
        Vaccine: v.vaccineName,
        AdministeredDate: formatDate(v.vaccinationDate),
        NextDueDate: formatDate(v.nextDueDate),
        Veterinarian: v.veterinarian,
      }),
      pdfHeaders: ['Tag', 'Vaccine', 'Administered', 'Next Due', 'Veterinarian'],
      pdfMapper: (v: any) => [
        v.animal?.tagNumber || 'N/A',
        v.vaccineName,
        formatDate(v.vaccinationDate),
        formatDate(v.nextDueDate),
        v.veterinarian,
      ],
    },
    {
      key: 'breeding',
      title: 'Breeding & Gestation Report',
      rows: data?.breeding || [],
      unit: 'breeding records',
      icon: GitMerge,
      iconClass: 'bg-purple-50 text-purple-700 border-purple-200',
      csvMapper: (b: any) => ({
        TagNumber: b.animal?.tagNumber || 'N/A',
        BreedingDate: formatDate(b.breedingDate),
        Method: b.method,
        BullBreed: b.bullBreed,
        PregnancyStatus: b.pregnancyStatus,
        ExpectedDelivery: formatDate(b.expectedDeliveryDate),
      }),
      pdfHeaders: ['Tag', 'Date', 'Method', 'Bull Breed', 'Status'],
      pdfMapper: (b: any) => [
        b.animal?.tagNumber || 'N/A',
        formatDate(b.breedingDate),
        b.method,
        b.bullBreed,
        b.pregnancyStatus,
      ],
    },
    {
      key: 'sales',
      title: 'Animal Sales Report',
      rows: data?.sales || [],
      unit: 'sales transactions',
      icon: ShoppingCart,
      iconClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      csvMapper: (s: any) => ({
        TagNumber: s.animal?.tagNumber || 'N/A',
        SaleDate: formatDate(s.saleDate),
        BuyerName: s.buyerName,
        SalePriceINR: s.salePrice,
        Reason: s.reason || '',
      }),
      pdfHeaders: ['Tag', 'Sale Date', 'Buyer', 'Price (INR)', 'Reason'],
      pdfMapper: (s: any) => [
        s.animal?.tagNumber || 'N/A',
        formatDate(s.saleDate),
        s.buyerName,
        formatCurrency(s.salePrice),
        s.reason || 'Commercial Sale',
      ],
    },
    {
      key: 'workforce',
      title: 'Workforce Directory Report',
      rows: data?.workforce || [],
      unit: 'staff records',
      icon: Users,
      iconClass: 'bg-blue-50 text-blue-700 border-blue-200',
      csvMapper: (w: any) => ({
        StaffCode: w.staffCode,
        Name: w.name,
        Farm: w.farm?.name || 'N/A',
        Position: w.position,
        Phone: w.phone,
        Status: w.status,
        JoiningDate: formatDate(w.joiningDate),
      }),
      pdfHeaders: ['Staff ID', 'Name', 'Farm', 'Position', 'Status'],
      pdfMapper: (w: any) => [
        w.staffCode,
        w.name,
        w.farm?.name || 'N/A',
        w.position,
        w.status,
      ],
    },
    {
      key: 'monitoring',
      title: 'Farm Monitoring Photos Log',
      rows: data?.monitoring || [],
      unit: 'photo records',
      icon: Camera,
      iconClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      csvMapper: (p: any) => ({
        Farm: p.farm?.name || 'N/A',
        Category: p.category,
        Title: p.title,
        UploadedBy: p.uploadedBy?.name || 'N/A',
        CapturedAt: formatDate(p.capturedAt),
        Latitude: p.latitude ?? '',
        Longitude: p.longitude ?? '',
      }),
      pdfHeaders: ['Farm', 'Category', 'Title', 'Uploader', 'Captured'],
      pdfMapper: (p: any) => [
        p.farm?.name || 'N/A',
        p.category,
        p.title,
        p.uploadedBy?.name || 'N/A',
        formatDate(p.capturedAt),
      ],
    },
  ];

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
            <span>AI Watchlist</span>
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
                <p className="text-[11px] text-emerald-100 uppercase font-bold">Milk Watchlist Items</p>
                <p className="text-2xl font-black text-white mt-1">{milkAlertsCount} Alerts</p>
              </div>
              <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20">
                <p className="text-[11px] text-emerald-100 uppercase font-bold">Health Risk Alerts</p>
                <p className="text-2xl font-black text-rose-200 mt-1">{healthRiskAlertsCount} Alerts</p>
              </div>
              <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20">
                <p className="text-[11px] text-emerald-100 uppercase font-bold">Overdue Vaccinations</p>
                <p className="text-2xl font-black text-amber-200 mt-1">{vaccinationAlertsCount} Tasks</p>
              </div>
            </div>
          </div>

          {/* AI Recommendations List */}
          <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs space-y-4">
            <h3 className="text-base font-bold text-[#17201A]">AI Priority Action Watchlist</h3>
            {aiInsights.length === 0 ? (
              <p className="text-xs text-[#647067] py-6 text-center">
                No current high-priority anomalies detected across farms.
              </p>
            ) : (
              <div className="space-y-3">
                {aiInsights.map((rec) => (
                  <div
                    key={rec.id}
                    className={`p-4 border rounded-xl flex items-start justify-between gap-3 ${
                      rec.severity === 'HIGH'
                        ? 'bg-rose-50 border-rose-200'
                        : rec.severity === 'WARNING'
                        ? 'bg-amber-50 border-amber-200'
                        : 'bg-[#F0FDF4] border-[#DCFCE7]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <Sparkles className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-bold text-xs text-[#17201A]">{rec.title}</h4>
                        <p className="text-xs text-[#647067] mt-0.5">{rec.message}</p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white border border-[#DDE5DE] text-[#17201A]">
                      {rec.severity}
                    </span>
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
                  <option value="daily">Today</option>
                  <option value="weekly">Last 7 Days</option>
                  <option value="monthly">This Month</option>
                  <option value="yearly">This Year</option>
                  <option value="custom">Custom Range</option>
                </select>
              </div>

              <select
                value={farmId}
                onChange={(e) => setFarmId(e.target.value)}
                className="px-3 py-2 bg-[#F6F8F5] border border-[#DDE5DE] text-[#17201A] rounded-xl text-xs font-semibold"
              >
                <option value="">All Authorized Farms</option>
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>

              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className="px-3 py-2 bg-[#F6F8F5] border border-[#DDE5DE] text-[#17201A] rounded-xl text-xs font-semibold"
              >
                <option value="all">All Modules</option>
                <option value="milk">Milk Only</option>
                <option value="expense">Expenses Only</option>
                <option value="feed">Feed Only</option>
                <option value="health">Health Only</option>
                <option value="vaccination">Vaccinations Only</option>
                <option value="breeding">Breeding Only</option>
                <option value="sales">Sales Only</option>
                <option value="workforce">Workforce Only</option>
                <option value="monitoring">Monitoring Photos Only</option>
              </select>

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
              {reportCards.map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.key} className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl border ${card.iconClass}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-bold text-sm text-[#17201A]">{card.title}</h3>
                          <p className="text-xs text-[#647067]">
                            {card.rows.length} {card.unit}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleExportCSV(card.key, card.rows, card.csvMapper)}
                          className="px-3 py-1.5 bg-[#F6F8F5] hover:bg-slate-100 text-[#17201A] font-bold text-xs rounded-xl flex items-center gap-1.5 border border-[#DDE5DE]"
                        >
                          <Download className="w-3.5 h-3.5" /> CSV
                        </button>
                        <button
                          onClick={() => handleExportPDF(card.key, card.pdfHeaders, card.rows.map(card.pdfMapper))}
                          className="px-3 py-1.5 bg-[#15803D] hover:bg-[#166534] text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-xs"
                        >
                          <FileText className="w-3.5 h-3.5" /> PDF
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

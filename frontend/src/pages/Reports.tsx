import React, { useEffect, useState } from 'react';
import { reportService } from '../services/reportService';
import { exportToCSV, formatDate, formatCurrency } from '../utils/formatters';
import { exportToPDF } from '../utils/pdfExport';
import {
  FileBarChart,
  Download,
  FileText,
  Calendar,
  Filter,
  Milk,
  Wheat,
  Receipt,
  HeartPulse,
  Syringe,
  GitMerge,
  ShoppingCart,
} from 'lucide-react';

export const Reports: React.FC = () => {
  const [range, setRange] = useState('monthly');
  const [reportType, setReportType] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [data, setData] = useState<any>(null);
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

  useEffect(() => {
    fetchReport();
  }, [range, reportType]);

  const handleExportCSV = (moduleName: string, rows: any[]) => {
    if (!rows || rows.length === 0) return alert('No data to export');
    exportToCSV(`dairy_farm_${moduleName}_report`, rows);
  };

  const handleExportPDF = (moduleName: string, headers: string[], rows: (string | number)[][]) => {
    if (!rows || rows.length === 0) return alert('No data to export');
    exportToPDF(`Dairy Farm - ${moduleName.toUpperCase()} Report`, headers, rows, `dairy_farm_${moduleName}_report`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Farm Intelligence Reports</h2>
          <p className="text-xs text-slate-500">Generate, review, and export comprehensive CSV & PDF operational reports</p>
        </div>
      </div>

      {/* Filter Options Controls */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Time Horizon</label>
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="daily">Daily Output</option>
              <option value="weekly">Weekly Summary (7 Days)</option>
              <option value="monthly">Monthly Report (Current Month)</option>
              <option value="yearly">Yearly Overview (Current Year)</option>
              <option value="custom">Custom Date Range</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Module Filter</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Modules</option>
              <option value="milk">Milk Production</option>
              <option value="feed">Feed Consumption</option>
              <option value="expense">Expenses</option>
              <option value="health">Health & Medical</option>
              <option value="vaccination">Vaccinations</option>
              <option value="breeding">Breeding & Gestation</option>
              <option value="sales">Animal Sales</option>
            </select>
          </div>

          {range === 'custom' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">From Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">To Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
                />
              </div>
            </>
          )}
        </div>

        {range === 'custom' && (
          <div className="flex justify-end pt-2">
            <button
              onClick={fetchReport}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs"
            >
              Apply Date Filter
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400">Compiling report data...</div>
      ) : !data ? (
        <div className="py-20 text-center text-slate-400">No report data retrieved.</div>
      ) : (
        <div className="space-y-8">
          {/* Milk Report Section */}
          {data.milk && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-800">
                    <Milk className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-800">Milk Production Report</h3>
                    <p className="text-xs text-slate-500">{data.milk.length} records generated</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      handleExportCSV(
                        'milk_production',
                        data.milk.map((m: any) => ({
                          Tag: m.animal?.tagNumber,
                          Name: m.animal?.name,
                          Breed: m.animal?.breed,
                          Date: m.productionDate.split('T')[0],
                          MorningLiters: m.morningLiters,
                          EveningLiters: m.eveningLiters,
                          TotalLiters: m.totalLiters,
                          Quality: m.quality,
                        }))
                      )
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
                  >
                    <Download className="w-3.5 h-3.5" /> CSV
                  </button>

                  <button
                    onClick={() =>
                      handleExportPDF(
                        'Milk Production',
                        ['Tag Number', 'Animal Name', 'Breed', 'Date', 'Morning (L)', 'Evening (L)', 'Total (L)', 'Quality'],
                        data.milk.map((m: any) => [
                          m.animal?.tagNumber,
                          m.animal?.name,
                          m.animal?.breed,
                          formatDate(m.productionDate),
                          m.morningLiters,
                          m.eveningLiters,
                          m.totalLiters,
                          m.quality,
                        ])
                      )
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl"
                  >
                    <FileText className="w-3.5 h-3.5" /> PDF
                  </button>
                </div>
              </div>

              {/* Table Preview */}
              <div className="overflow-x-auto max-h-60 custom-scrollbar">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] sticky top-0">
                    <tr>
                      <th className="py-2 px-3">Tag</th>
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3">Morning</th>
                      <th className="py-2 px-3">Evening</th>
                      <th className="py-2 px-3">Total</th>
                      <th className="py-2 px-3">Quality</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.milk.slice(0, 10).map((m: any) => (
                      <tr key={m.id}>
                        <td className="py-2 px-3 font-bold">{m.animal?.tagNumber}</td>
                        <td className="py-2 px-3">{formatDate(m.productionDate)}</td>
                        <td className="py-2 px-3">{m.morningLiters} L</td>
                        <td className="py-2 px-3">{m.eveningLiters} L</td>
                        <td className="py-2 px-3 font-bold text-emerald-600">{m.totalLiters} L</td>
                        <td className="py-2 px-3">{m.quality}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Expenses Report Section */}
          {data.expenses && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-rose-100 text-rose-800">
                    <Receipt className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-800">Farm Expenses Report</h3>
                    <p className="text-xs text-slate-500">{data.expenses.length} records generated</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      handleExportCSV(
                        'farm_expenses',
                        data.expenses.map((e: any) => ({
                          Farm: e.farm?.name,
                          Date: e.expenseDate.split('T')[0],
                          Category: e.category,
                          Description: e.description,
                          Amount: e.amount,
                        }))
                      )
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl"
                  >
                    <Download className="w-3.5 h-3.5" /> CSV
                  </button>

                  <button
                    onClick={() =>
                      handleExportPDF(
                        'Farm Expenses',
                        ['Farm Name', 'Date', 'Category', 'Description', 'Amount'],
                        data.expenses.map((e: any) => [
                          e.farm?.name,
                          formatDate(e.expenseDate),
                          e.category,
                          e.description,
                          formatCurrency(e.amount),
                        ])
                      )
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl"
                  >
                    <FileText className="w-3.5 h-3.5" /> PDF
                  </button>
                </div>
              </div>

              {/* Table Preview */}
              <div className="overflow-x-auto max-h-60 custom-scrollbar">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] sticky top-0">
                    <tr>
                      <th className="py-2 px-3">Farm</th>
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3">Category</th>
                      <th className="py-2 px-3">Description</th>
                      <th className="py-2 px-3">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.expenses.slice(0, 10).map((e: any) => (
                      <tr key={e.id}>
                        <td className="py-2 px-3 font-bold">{e.farm?.name}</td>
                        <td className="py-2 px-3">{formatDate(e.expenseDate)}</td>
                        <td className="py-2 px-3 font-semibold text-rose-600">{e.category}</td>
                        <td className="py-2 px-3 truncate max-w-xs">{e.description}</td>
                        <td className="py-2 px-3 font-bold text-rose-600">{formatCurrency(e.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

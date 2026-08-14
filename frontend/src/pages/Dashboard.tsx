import React, { useEffect, useState } from 'react';
import { dashboardService } from '../services/dashboardService';
import { DashboardSummary } from '../types';
import { StatCard } from '../components/StatCard';
import { formatCurrency, formatDate } from '../utils/formatters';
import {
  Building2,
  Beef,
  Milk,
  Receipt,
  Syringe,
  HeartPulse,
  Baby,
  TrendingUp,
  AlertTriangle,
  Wheat,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts';

const PIE_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6'];

export const Dashboard: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [milkChartData, setMilkChartData] = useState<any[]>([]);
  const [expenseChartData, setExpenseChartData] = useState<any[]>([]);
  const [feedChartData, setFeedChartData] = useState<any[]>([]);
  const [topAnimalsData, setTopAnimalsData] = useState<any[]>([]);
  const [breedsData, setBreedsData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [sumRes, milkRes, expRes, feedRes, topRes, breedsRes] = await Promise.all([
          dashboardService.getSummary(),
          dashboardService.getMilkChart(),
          dashboardService.getExpensesChart(),
          dashboardService.getFeedChart(),
          dashboardService.getTopAnimalsChart(),
          dashboardService.getBreedsChart(),
        ]);

        if (sumRes.success) setSummary(sumRes.data);
        if (milkRes.success) setMilkChartData(milkRes.data);
        if (expRes.success) setExpenseChartData(expRes.data);
        if (feedRes.success) setFeedChartData(feedRes.data);
        if (topRes.success) setTopAnimalsData(topRes.data);
        if (breedsRes.success) setBreedsData(breedsRes.data);
      } catch (err) {
        console.error('Error loading dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-slate-500">Fetching live farm metrics...</p>
        </div>
      </div>
    );
  }

  const speciesPieData = [
    { name: 'Cows', value: summary?.cowsCount || 0 },
    { name: 'Buffaloes', value: summary?.buffaloesCount || 0 },
  ];

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-green-700 to-teal-800 rounded-3xl p-6 md:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 text-xs font-semibold mb-3">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Farm Analytics Dashboard</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">Dairy Production & Cattle Operations</h2>
          <p className="text-xs md:text-sm text-emerald-100/90 mt-1 max-w-xl">
            Monitor milk output, livestock health, feed utilization, expenses, and breeding schedules in real-time.
          </p>
        </div>

        <div className="flex gap-3 z-10">
          <div className="bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/20 text-center">
            <p className="text-xs text-emerald-200 uppercase font-bold tracking-wider">Milk Today</p>
            <p className="text-2xl font-black">{summary?.milkTodayLiters.toFixed(1)} L</p>
          </div>
          <div className="bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/20 text-center">
            <p className="text-xs text-emerald-200 uppercase font-bold tracking-wider">Active Animals</p>
            <p className="text-2xl font-black">{summary?.activeAnimals}</p>
          </div>
        </div>
      </div>

      {/* Primary KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Total Farms"
          value={summary?.totalFarms || 0}
          subtitle="Managed operations"
          icon={Building2}
          color="emerald"
        />
        <StatCard
          title="Total Animals"
          value={summary?.totalAnimals || 0}
          subtitle={`${summary?.activeAnimals || 0} active, ${summary?.cowsCount || 0} Cows, ${summary?.buffaloesCount || 0} Buffaloes`}
          icon={Beef}
          color="blue"
        />
        <StatCard
          title="Milk Produced Today"
          value={`${(summary?.milkTodayLiters || 0).toFixed(1)} L`}
          subtitle="Morning + Evening Liters"
          icon={Milk}
          color="emerald"
          badge="Live"
        />
        <StatCard
          title="Milk This Month"
          value={`${(summary?.milkThisMonthLiters || 0).toLocaleString()} L`}
          subtitle="Cumulative output"
          icon={TrendingUp}
          color="purple"
        />
        <StatCard
          title="Monthly Feed Cost"
          value={formatCurrency(summary?.monthlyFeedCost || 0)}
          subtitle="Ration & Fodder"
          icon={Wheat}
          color="amber"
        />
        <StatCard
          title="Monthly Expenses"
          value={formatCurrency(summary?.monthlyExpenses || 0)}
          subtitle="Operations & Veterinary"
          icon={Receipt}
          color="rose"
        />
        <StatCard
          title="Vaccinations Due"
          value={summary?.vaccinationsDueSoon || 0}
          subtitle={`${summary?.vaccinationsOverdue || 0} overdue`}
          icon={Syringe}
          color={summary?.vaccinationsOverdue ? 'rose' : 'amber'}
          badge={summary?.vaccinationsOverdue ? 'Overdue Warning' : 'Upcoming'}
        />
        <StatCard
          title="Pregnant Animals"
          value={summary?.pregnantAnimals || 0}
          subtitle="Confirmed Gestation"
          icon={Baby}
          color="purple"
        />
      </div>

      {/* Health Warning Banner if recent health issues */}
      {summary?.recentHealthIssues && summary.recentHealthIssues.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 rounded-xl bg-amber-500 text-white">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-amber-900">Recent Livestock Health Alerts</h3>
              <p className="text-xs text-amber-700">Immediate veterinarian attention or treatment recommended</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
            {summary.recentHealthIssues.slice(0, 3).map((issue) => (
              <div key={issue.id} className="p-3 bg-white rounded-xl border border-amber-200/80 shadow-xs">
                <div className="flex justify-between items-start">
                  <span className="font-bold text-xs text-slate-800">{issue.animal?.tagNumber} ({issue.animal?.name})</span>
                  <span className="text-[10px] bg-amber-100 text-amber-800 font-semibold px-2 py-0.5 rounded">
                    {formatDate(issue.recordDate)}
                  </span>
                </div>
                <p className="text-xs font-semibold text-rose-600 mt-1">{issue.condition}</p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">Vet: {issue.veterinarian}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 1. Daily Milk Production Line Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-base font-bold text-slate-800">Daily Milk Production Trend</h3>
              <p className="text-xs text-slate-500">Output in liters over the last 30 days</p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">Liters Output</span>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={milkChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(val) => val.substring(5)} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  formatter={(val: number) => [`${val} Liters`, 'Milk Output']}
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                />
                <Line type="monotone" dataKey="totalLiters" stroke="#10b981" strokeWidth={3} dot={{ r: 3, fill: '#10b981' }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Cattle Species Distribution Donut Chart */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-800">Livestock Distribution</h3>
            <p className="text-xs text-slate-500">Cows vs Buffaloes breakdown</p>
          </div>
          <div className="h-56 w-full my-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={speciesPieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={5} dataKey="value">
                  {speciesPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px' }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-around pt-3 border-t border-slate-100 text-center text-xs">
            <div>
              <p className="text-slate-500">Cows</p>
              <p className="font-bold text-slate-800 text-base">{summary?.cowsCount}</p>
            </div>
            <div>
              <p className="text-slate-500">Buffaloes</p>
              <p className="font-bold text-slate-800 text-base">{summary?.buffaloesCount}</p>
            </div>
          </div>
        </div>

        {/* 3. Monthly Expenses Breakdown Bar Chart */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-800">Expenses by Category</h3>
            <p className="text-xs text-slate-500">Farm expenditure breakdown (₹)</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expenseChartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis dataKey="category" type="category" tick={{ fontSize: 10, fill: '#64748b' }} width={85} />
                <Tooltip formatter={(val: number) => [`₹${val.toLocaleString()}`, 'Amount']} contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px' }} />
                <Bar dataKey="amount" fill="#ef4444" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Feed Consumption by Type Bar Chart */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-800">Feed Ration Utilization</h3>
            <p className="text-xs text-slate-500">Total Kilograms consumed by feed type</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={feedChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="feedType" tick={{ fontSize: 9, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip formatter={(val: number) => [`${val} Kg`, 'Quantity']} contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px' }} />
                <Bar dataKey="quantityKg" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5. Top Milk Producing Animals Bar Chart */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-800">Top Producing Cattle</h3>
            <p className="text-xs text-slate-500">Highest milk yield animals (Total Liters)</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topAnimalsData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="tagNumber" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip formatter={(val: number) => [`${val} Liters`, 'Total Output']} contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px' }} />
                <Bar dataKey="totalLiters" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

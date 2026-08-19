import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { dashboardService } from '../services/dashboardService';
import { DashboardSummary } from '../types';
import { StatCard } from '../components/StatCard';
import { SkeletonCard, SkeletonChart } from '../components/Skeletons';
import { formatCurrency, formatDate } from '../utils/formatters';
import {
  Building2,
  Beef,
  Milk,
  Receipt,
  Syringe,
  TrendingUp,
  AlertTriangle,
  Wheat,
  Coins,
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

const PIE_COLORS = ['#15803D', '#2563EB', '#D97706', '#EC4899', '#8B5CF6'];

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [milkChartData, setMilkChartData] = useState<any[]>([]);
  const [expenseChartData, setExpenseChartData] = useState<any[]>([]);
  const [feedChartData, setFeedChartData] = useState<any[]>([]);
  const [topAnimalsData, setTopAnimalsData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [sumRes, milkRes, expRes, feedRes, topRes] = await Promise.all([
          dashboardService.getSummary(),
          dashboardService.getMilkChart(),
          dashboardService.getExpensesChart(),
          dashboardService.getFeedChart(),
          dashboardService.getTopAnimalsChart(),
        ]);

        if (sumRes.success) setSummary(sumRes.data);
        if (milkRes.success) setMilkChartData(milkRes.data);
        if (expRes.success) setExpenseChartData(expRes.data);
        if (feedRes.success) setFeedChartData(feedRes.data);
        if (topRes.success) setTopAnimalsData(topRes.data);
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
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <SkeletonChart />
          </div>
          <SkeletonChart />
        </div>
      </div>
    );
  }

  const speciesPieData = [
    { name: 'Cows', value: summary?.cowsCount || 0 },
    { name: 'Buffaloes', value: summary?.buffaloesCount || 0 },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Compact Welcome Section */}
      <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#17201A]">Good morning, {user?.name || 'Farmer'} 👋</h2>
          <p className="text-xs text-[#647067] mt-0.5">Here's an overview of your farm operations today.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-[#F0FDF4] px-4 py-2 rounded-xl border border-[#DCFCE7] text-center">
            <p className="text-[10px] text-[#15803D] uppercase font-bold tracking-wider">Active Animals</p>
            <p className="text-lg font-black text-[#15803D]">{summary?.activeAnimals || 0}</p>
          </div>
          <div className="bg-white px-4 py-2 rounded-xl border border-[#DDE5DE] text-center">
            <p className="text-[10px] text-[#647067] uppercase font-bold tracking-wider">Milk Today</p>
            <p className="text-lg font-black text-[#17201A]">{summary?.milkTodayLiters?.toFixed(1) || 0} L</p>
          </div>
        </div>
      </div>

      {/* Primary KPI Cards Grid (4 per row on desktop) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Total Farms"
          value={summary?.totalFarms || 0}
          subtitle="Registered locations"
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
          title="Milk Average / Animal"
          value={`${(summary?.avgMilkPerAnimal || 0).toFixed(1)} L/day`}
          subtitle="Average yield per active cow"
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
          title="Estimated Net Profit"
          value={formatCurrency(summary?.estimatedProfit || 0)}
          subtitle="Revenue - Expenses"
          icon={Coins}
          color="emerald"
        />
        <StatCard
          title="Vaccinations Due"
          value={summary?.vaccinationsDueSoon || 0}
          subtitle={`${summary?.vaccinationsOverdue || 0} overdue`}
          icon={Syringe}
          color={summary?.vaccinationsOverdue ? 'rose' : 'amber'}
          badge={summary?.vaccinationsOverdue ? 'Overdue' : 'Upcoming'}
        />
      </div>

      {/* Health Warning Card Section */}
      {summary?.recentHealthIssues && summary.recentHealthIssues.length > 0 && (
        <div className="bg-white rounded-2xl p-5 border border-[#DDE5DE] shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-[#DDE5DE] pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <h3 className="text-sm font-bold text-[#17201A]">Livestock Health Alerts</h3>
            </div>
            <span className="text-xs font-semibold text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
              {summary.recentHealthIssues.length} requiring attention
            </span>
          </div>

          <div className="divide-y divide-[#DDE5DE]">
            {summary.recentHealthIssues.slice(0, 3).map((issue) => (
              <div key={issue.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-[#17201A]">{issue.animal?.tagNumber}</span>
                  <span className="text-[#647067] ml-2">({issue.animal?.name})</span>
                </div>
                <span className="font-semibold text-rose-600">{issue.condition}</span>
                <span className="text-[#647067]">{formatDate(issue.recordDate)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 1. Daily Milk Production Line Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-sm font-bold text-[#17201A]">Milk Production</h3>
              <p className="text-xs text-[#647067]">Daily milk output in liters</p>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7]">
              Liters
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={milkChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#647067' }} tickFormatter={(val) => val.substring(5)} />
                <YAxis tick={{ fontSize: 11, fill: '#647067' }} />
                <Tooltip
                  formatter={(val: number) => [`${val} Liters`, 'Output']}
                  contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #DDE5DE', borderRadius: '12px', color: '#17201A', fontSize: '12px' }}
                />
                <Line type="monotone" dataKey="totalLiters" stroke="#15803D" strokeWidth={2.5} dot={{ r: 3, fill: '#15803D' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Cattle Species Distribution Donut Chart */}
        <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#17201A]">Livestock Distribution</h3>
            <p className="text-xs text-[#647067]">Cows vs Buffaloes breakdown</p>
          </div>
          <div className="h-48 w-full my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={speciesPieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={4} dataKey="value">
                  {speciesPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #DDE5DE', borderRadius: '12px', color: '#17201A', fontSize: '12px' }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-around pt-3 border-t border-[#DDE5DE] text-center text-xs">
            <div>
              <p className="text-[#647067]">Cows</p>
              <p className="font-bold text-[#17201A] text-sm">{summary?.cowsCount || 0}</p>
            </div>
            <div>
              <p className="text-[#647067]">Buffaloes</p>
              <p className="font-bold text-[#17201A] text-sm">{summary?.buffaloesCount || 0}</p>
            </div>
          </div>
        </div>

        {/* 3. Monthly Expenses Breakdown Bar Chart */}
        <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-[#17201A]">Expenses by Category</h3>
            <p className="text-xs text-[#647067]">Expenditure breakdown (₹)</p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expenseChartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E7EB" />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#647067' }} />
                <YAxis dataKey="category" type="category" tick={{ fontSize: 10, fill: '#647067' }} width={80} />
                <Tooltip formatter={(val: number) => [`₹${val.toLocaleString()}`, 'Amount']} contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #DDE5DE', borderRadius: '12px', color: '#17201A', fontSize: '12px' }} />
                <Bar dataKey="amount" fill="#DC2626" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Feed Consumption by Type Bar Chart */}
        <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-[#17201A]">Feed Ration Utilization</h3>
            <p className="text-xs text-[#647067]">Total Kilograms consumed</p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={feedChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis dataKey="feedType" tick={{ fontSize: 9, fill: '#647067' }} />
                <YAxis tick={{ fontSize: 10, fill: '#647067' }} />
                <Tooltip formatter={(val: number) => [`${val} Kg`, 'Quantity']} contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #DDE5DE', borderRadius: '12px', color: '#17201A', fontSize: '12px' }} />
                <Bar dataKey="quantityKg" fill="#D97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5. Top Milk Producing Animals Bar Chart */}
        <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-[#17201A]">Top Producing Cattle</h3>
            <p className="text-xs text-[#647067]">Highest milk yield animals (Liters)</p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topAnimalsData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis dataKey="tagNumber" tick={{ fontSize: 10, fill: '#647067' }} />
                <YAxis tick={{ fontSize: 10, fill: '#647067' }} />
                <Tooltip formatter={(val: number) => [`${val} Liters`, 'Total Output']} contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #DDE5DE', borderRadius: '12px', color: '#17201A', fontSize: '12px' }} />
                <Bar dataKey="totalLiters" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

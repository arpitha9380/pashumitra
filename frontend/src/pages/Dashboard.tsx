import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardService } from '../services/dashboardService';
import { farmService } from '../services/farmService';
import { monitoringService } from '../services/monitoringService';
import { DashboardSummary, Farm, FarmComparisonItem, FarmMonitoringPhoto } from '../types';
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
  Users,
  Camera,
  MapPin,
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
  const [farms, setFarms] = useState<Farm[]>([]);
  const [selectedFarmId, setSelectedFarmId] = useState<string>('');
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [comparisons, setComparisons] = useState<FarmComparisonItem[]>([]);
  const [latestPhotos, setLatestPhotos] = useState<FarmMonitoringPhoto[]>([]);
  const [milkChartData, setMilkChartData] = useState<any[]>([]);
  const [expenseChartData, setExpenseChartData] = useState<any[]>([]);
  const [feedChartData, setFeedChartData] = useState<any[]>([]);
  const [topAnimalsData, setTopAnimalsData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadFarms = async () => {
      try {
        const res = await farmService.getFarms();
        if (res.success && Array.isArray(res.data)) setFarms(res.data);
      } catch {
        // Ignore
      }
    };
    loadFarms();
  }, []);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      const farmNum = selectedFarmId ? parseInt(selectedFarmId, 10) : undefined;
      try {
        const [sumRes, milkRes, expRes, feedRes, topRes, compRes, photoRes] = await Promise.all([
          dashboardService.getSummary(farmNum),
          dashboardService.getMilkChart(farmNum),
          dashboardService.getExpensesChart(farmNum),
          dashboardService.getFeedChart(farmNum),
          dashboardService.getTopAnimalsChart(farmNum),
          dashboardService.getFarmComparison(),
          monitoringService.getPhotos({ ...(farmNum ? { farmId: farmNum } : {}), limit: 4 }),
        ]);

        if (sumRes.success) setSummary(sumRes.data);
        if (milkRes.success) setMilkChartData(milkRes.data);
        if (expRes.success) setExpenseChartData(expRes.data);
        if (feedRes.success) setFeedChartData(feedRes.data);
        if (topRes.success) setTopAnimalsData(topRes.data);
        if (compRes.success) setComparisons(compRes.data);
        if (photoRes.success) setLatestPhotos(photoRes.data);
      } catch (err) {
        console.error('Error loading dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [selectedFarmId]);

  if (loading && !summary) {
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
      {/* Welcome & Farm Scope Switcher */}
      <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#17201A]">Good morning, {user?.name || 'Farmer'} 👋</h2>
          <p className="text-xs text-[#647067] mt-0.5">
            {selectedFarmId
              ? `Viewing analytics for ${farms.find((f) => String(f.id) === selectedFarmId)?.name || 'selected farm'}`
              : 'Consolidated overview across all your authorized farms'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {farms.length > 0 && (
            <select
              value={selectedFarmId}
              onChange={(e) => setSelectedFarmId(e.target.value)}
              className="px-3.5 py-2 bg-[#F6F8F5] border border-[#DDE5DE] rounded-xl text-xs font-bold text-[#17201A] focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
            >
              <option value="">All Authorized Farms ({farms.length})</option>
              {farms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.district})
                </option>
              ))}
            </select>
          )}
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

      {/* Primary KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Authorized Farms"
          value={summary?.totalFarms || 0}
          subtitle="Active locations"
          icon={Building2}
          color="emerald"
        />
        <StatCard
          title="Total Animals"
          value={summary?.totalAnimals || 0}
          subtitle={`${summary?.activeAnimals || 0} active (${summary?.cowsCount || 0}C / ${summary?.buffaloesCount || 0}B)`}
          icon={Beef}
          color="blue"
        />
        <StatCard
          title="Milk Produced Today"
          value={`${(summary?.milkTodayLiters || 0).toFixed(1)} L`}
          subtitle="Morning + Evening"
          icon={Milk}
          color="emerald"
          badge="Live"
        />
        <StatCard
          title="Avg Yield / Animal"
          value={`${(summary?.averageMilkPerAnimal || 0).toFixed(1)} L/day`}
          subtitle="Daily per active animal"
          icon={TrendingUp}
          color="purple"
        />
        <StatCard
          title="Active Workforce"
          value={summary?.activeWorkforceCount || 0}
          subtitle={`${summary?.monitoringPhotosCount || 0} monitoring photos`}
          icon={Users}
          color="blue"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
          subtitle="Operations & Feed"
          icon={Receipt}
          color="rose"
        />
        <StatCard
          title="Estimated Net Profit"
          value={formatCurrency(summary?.estimatedProfitMonth || 0)}
          subtitle="Monthly Revenue - Expenses"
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
              {summary.recentHealthIssues.length} recent cases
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

      {/* Multi-Farm Comparison Section (visible when user has >1 authorized farm) */}
      {comparisons.length > 1 && (
        <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#17201A]">Multi-Farm Performance Comparison (30 Days)</h3>
              <p className="text-xs text-[#647067]">Compare milk yield, expenses, profitability, staff, and health across authorized farms</p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisons}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                <XAxis dataKey="farmName" tick={{ fontSize: 10, fill: '#647067' }} />
                <YAxis tick={{ fontSize: 10, fill: '#647067' }} />
                <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #DDE5DE', borderRadius: '12px', fontSize: '12px' }} />
                <Legend />
                <Bar dataKey="revenue30Days" name="Revenue (₹)" fill="#15803D" radius={[4, 4, 0, 0]} />
                <Bar dataKey="totalExpenses30Days" name="Expenses (₹)" fill="#DC2626" radius={[4, 4, 0, 0]} />
                <Bar dataKey="estimatedProfit30Days" name="Profit (₹)" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#F6F8F5] border-b border-[#DDE5DE] text-[10px] font-bold uppercase text-[#647067]">
                  <th className="py-2.5 px-3">Farm</th>
                  <th className="py-2.5 px-3">Animals</th>
                  <th className="py-2.5 px-3">30d Milk (L)</th>
                  <th className="py-2.5 px-3">Avg L/Animal/Day</th>
                  <th className="py-2.5 px-3">30d Expenses</th>
                  <th className="py-2.5 px-3">30d Profit</th>
                  <th className="py-2.5 px-3">Staff</th>
                  <th className="py-2.5 px-3">Alerts (Vac / Health)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE5DE]">
                {comparisons.map((c) => (
                  <tr key={c.farmId} className="hover:bg-[#F6F8F5]/70">
                    <td className="py-2.5 px-3 font-bold text-[#17201A]">
                      {c.farmName} <span className="font-normal text-[#647067]">({c.district})</span>
                    </td>
                    <td className="py-2.5 px-3">{c.activeAnimals}</td>
                    <td className="py-2.5 px-3 font-bold text-[#15803D]">{c.milk30DaysLiters} L</td>
                    <td className="py-2.5 px-3">{c.avgDailyMilkPerAnimal} L</td>
                    <td className="py-2.5 px-3 text-rose-600 font-semibold">{formatCurrency(c.totalExpenses30Days)}</td>
                    <td className={`py-2.5 px-3 font-bold ${c.estimatedProfit30Days >= 0 ? 'text-[#15803D]' : 'text-rose-600'}`}>
                      {formatCurrency(c.estimatedProfit30Days)}
                    </td>
                    <td className="py-2.5 px-3">{c.activeStaff}</td>
                    <td className="py-2.5 px-3">
                      <span className="text-amber-700 font-semibold">{c.overdueVaccines} vac</span> •{' '}
                      <span className="text-rose-600 font-semibold">{c.recentHealthIssues} health</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Latest Farm Monitoring Photographs */}
      <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-[#15803D]" />
            <div>
              <h3 className="text-sm font-bold text-[#17201A]">Latest Farm Monitoring Photographs</h3>
              <p className="text-xs text-[#647067]">Recent condition evidence uploaded by authorized farm personnel</p>
            </div>
          </div>
          <Link to="/monitoring" className="text-xs font-bold text-[#15803D] hover:underline">
            View / Upload Photos →
          </Link>
        </div>

        {latestPhotos.length === 0 ? (
          <p className="text-xs text-[#647067] py-4 text-center bg-[#F6F8F5] rounded-xl border border-[#DDE5DE]">
            No monitoring photographs uploaded for this selection yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {latestPhotos.map((photo) => (
              <Link
                key={photo.id}
                to="/monitoring"
                className="rounded-xl border border-[#DDE5DE] overflow-hidden bg-[#FAFBF9] hover:shadow-sm transition-all"
              >
                <img src={photo.imageUrl} alt={photo.title} className="w-full h-32 object-cover" />
                <div className="p-3 space-y-1">
                  <span className="text-[10px] font-extrabold text-[#15803D] uppercase">
                    {photo.category.replace(/_/g, ' ')}
                  </span>
                  <p className="text-xs font-bold text-[#17201A] truncate">{photo.title}</p>
                  <p className="text-[11px] text-[#647067] truncate">
                    {photo.farm?.name} • {formatDate(photo.capturedAt)}
                  </p>
                  {photo.latitude != null && photo.longitude != null && (
                    <p className="text-[10px] text-[#15803D] flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {photo.latitude.toFixed(3)}, {photo.longitude.toFixed(3)}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Visualizations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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

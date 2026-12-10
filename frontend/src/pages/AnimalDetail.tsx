import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { animalService } from '../services/animalService';
import { Animal } from '../types';
import { formatDate, formatCurrency } from '../utils/formatters';
import { SkeletonCard } from '../components/Skeletons';
import { EmptyState } from '../components/EmptyState';
import api from '../services/api';
import {
  Beef,
  ArrowLeft,
  HeartPulse,
  Syringe,
  Wheat,
  Milk,
  GitMerge,
  ShoppingCart,
  Info,
  Sparkles,
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export const AnimalDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    'Overview' | 'Health' | 'Vaccinations' | 'Feed' | 'Milk' | 'Breeding' | 'Sales' | 'AI Insights'
  >('Overview');

  const [aiPrediction, setAiPrediction] = useState<any>(null);
  const [aiHealthRisk, setAiHealthRisk] = useState<any>(null);
  const [aiFeedRec, setAiFeedRec] = useState<any>(null);

  useEffect(() => {
    const fetchAnimalData = async () => {
      if (!id) return;
      try {
        const res = await animalService.getAnimalById(parseInt(id, 10));
        if (res.success) setAnimal(res.data);

        const [predRes, riskRes, feedRes] = await Promise.allSettled([
          api.get(`/ai/predict-milk/${id}`),
          api.get(`/ai/health-risk/${id}`),
          api.get(`/ai/feed-recommendations/${id}`),
        ]);
        if (predRes.status === 'fulfilled' && predRes.value.data?.success) {
          setAiPrediction(predRes.value.data.data);
        }
        if (riskRes.status === 'fulfilled' && riskRes.value.data?.success) {
          setAiHealthRisk(riskRes.value.data.data);
        }
        if (feedRes.status === 'fulfilled' && feedRes.value.data?.success) {
          setAiFeedRec(feedRes.value.data.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnimalData();
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (!animal) {
    return (
      <EmptyState
        title="Animal Profile Not Found"
        description="The requested livestock profile does not exist or has been removed."
        actionLabel="Back to Animals List"
        onAction={() => navigate('/animals')}
        icon={<Beef className="w-8 h-8" />}
      />
    );
  }

  const dob = new Date(animal.dateOfBirth);
  const ageYears = Math.floor((new Date().getTime() - dob.getTime()) / (365.25 * 24 * 60 * 60 * 1000));

  const milkChartData = animal.milkRecords
    ? [...animal.milkRecords].reverse().map((m) => ({
        date: m.productionDate.split('T')[0],
        morning: m.morningLiters,
        evening: m.eveningLiters,
        total: m.totalLiters,
      }))
    : [];

  const milkChangePercent =
    aiPrediction && aiPrediction.currentAverageLiters > 0
      ? (((aiPrediction.forecast7Days - aiPrediction.currentAverageLiters) / aiPrediction.currentAverageLiters) * 100).toFixed(1)
      : null;

  const tabs = [
    { name: 'Overview', icon: Info },
    { name: 'Health', icon: HeartPulse },
    { name: 'Vaccinations', icon: Syringe },
    { name: 'Feed', icon: Wheat },
    { name: 'Milk', icon: Milk },
    { name: 'Breeding', icon: GitMerge },
    { name: 'Sales', icon: ShoppingCart },
    { name: 'AI Insights', icon: Sparkles },
  ];

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate('/animals')}
        className="inline-flex items-center gap-2 text-xs font-bold text-[#647067] hover:text-[#15803D] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Animals List</span>
      </button>

      {/* Header Profile Card */}
      <div className="bg-white rounded-3xl p-6 border border-[#DDE5DE] shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-[#DDE5DE]">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#15803D] text-white font-black text-2xl flex items-center justify-center shadow-xs">
              {animal.tagNumber.substring(0, 3)}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold text-[#17201A]">{animal.name}</h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F6F8F5] text-[#17201A] border border-[#DDE5DE]">
                  Tag #{animal.tagNumber}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                    animal.status === 'ACTIVE'
                      ? 'bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7]'
                      : animal.status === 'SOLD'
                      ? 'bg-slate-100 text-slate-700 border border-slate-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {animal.status}
                </span>
              </div>
              <p className="text-xs text-[#647067] mt-1">
                {animal.breed} • {animal.species} ({animal.gender}) • {ageYears} Years Old
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-[10px] text-[#647067] uppercase font-bold">Farm Location</p>
              <p className="text-xs font-bold text-[#17201A]">{animal.farm?.name}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 bg-[#F6F8F5] rounded-xl border border-[#DDE5DE]">
            <span className="text-[10px] text-[#647067] font-bold uppercase">Weight</span>
            <p className="font-extrabold text-[#17201A]">{animal.weight} Kg</p>
          </div>
          <div className="p-3 bg-[#F6F8F5] rounded-xl border border-[#DDE5DE]">
            <span className="text-[10px] text-[#647067] font-bold uppercase">Color</span>
            <p className="font-extrabold text-[#17201A]">{animal.color}</p>
          </div>
          <div className="p-3 bg-[#F6F8F5] rounded-xl border border-[#DDE5DE]">
            <span className="text-[10px] text-[#647067] font-bold uppercase">Date of Birth</span>
            <p className="font-extrabold text-[#17201A]">{formatDate(animal.dateOfBirth)}</p>
          </div>
          <div className="p-3 bg-[#F6F8F5] rounded-xl border border-[#DDE5DE]">
            <span className="text-[10px] text-[#647067] font-bold uppercase">Purchase Value</span>
            <p className="font-extrabold text-[#17201A]">{formatCurrency(animal.purchasePrice)}</p>
          </div>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="flex border-b border-[#DDE5DE] overflow-x-auto custom-scrollbar gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.name;
          return (
            <button
              key={tab.name}
              onClick={() => setActiveTab(tab.name as any)}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-bold transition-all border-b-2 whitespace-nowrap ${
                isActive
                  ? 'border-[#15803D] text-[#15803D] bg-[#F0FDF4]'
                  : 'border-transparent text-[#647067] hover:text-[#17201A]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.name}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div className="space-y-6">
        {activeTab === 'Overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs space-y-4">
              <h3 className="text-base font-bold text-[#17201A]">Animal Information</h3>
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-[#647067]">Tag Number:</span>
                  <p className="font-bold text-[#17201A]">{animal.tagNumber}</p>
                </div>
                <div>
                  <span className="text-[#647067]">Name:</span>
                  <p className="font-bold text-[#17201A]">{animal.name}</p>
                </div>
                <div>
                  <span className="text-[#647067]">Species:</span>
                  <p className="font-bold text-[#17201A]">{animal.species}</p>
                </div>
                <div>
                  <span className="text-[#647067]">Breed:</span>
                  <p className="font-bold text-[#17201A]">{animal.breed}</p>
                </div>
                <div>
                  <span className="text-[#647067]">Gender:</span>
                  <p className="font-bold text-[#17201A]">{animal.gender}</p>
                </div>
                <div>
                  <span className="text-[#647067]">Status:</span>
                  <p className="font-bold text-[#17201A]">{animal.status}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs space-y-4">
              <h3 className="text-base font-bold text-[#17201A]">Recent Production Curve</h3>
              <div className="h-48 w-full">
                {milkChartData.length === 0 ? (
                  <p className="text-xs text-[#647067] text-center py-16">No milk production logs available</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={milkChartData.slice(-10)}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                      <XAxis dataKey="date" tick={{ fontSize: 9, fill: '#647067' }} />
                      <YAxis tick={{ fontSize: 9, fill: '#647067' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', border: '1px solid #DDE5DE', borderRadius: '12px', color: '#17201A', fontSize: '12px' }} />
                      <Line type="monotone" dataKey="total" stroke="#15803D" strokeWidth={2} dot={{ r: 2 }} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'AI Insights' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Milk Forecast Card */}
            <div className="bg-[#15803D] text-white rounded-3xl p-6 shadow-md space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-100 font-bold text-xs uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 text-emerald-300" />
                  <span>AI Milk Forecast</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/10 border border-white/20">
                  7 / 14 / 30 Days
                </span>
              </div>

              {aiPrediction ? (
                <>
                  <div>
                    <p className="text-xs text-emerald-100">Predicted 7-Day Average Yield</p>
                    <p className="text-3xl font-black mt-1">{aiPrediction.forecast7Days.toFixed(1)} L/day</p>
                    <p className="text-xs text-emerald-200 font-semibold mt-1">
                      {Number(milkChangePercent) > 0 ? '+' : ''}
                      {milkChangePercent}% vs {aiPrediction.currentAverageLiters.toFixed(1)} L/day avg
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs bg-white/10 p-3 rounded-xl">
                    <div>
                      <p className="text-emerald-200 text-[10px]">14-Day Forecast</p>
                      <p className="font-bold">{aiPrediction.forecast14Days.toFixed(1)} L/day</p>
                    </div>
                    <div>
                      <p className="text-emerald-200 text-[10px]">30-Day Forecast</p>
                      <p className="font-bold">{aiPrediction.forecast30Days.toFixed(1)} L/day</p>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-emerald-600 text-xs text-emerald-100 space-y-1">
                    <p>
                      Confidence: <strong className="text-white">{aiPrediction.confidenceLevel} ({aiPrediction.confidenceScore}%)</strong>
                    </p>
                    <p className="text-[11px] text-emerald-100/80">
                      Range: {aiPrediction.lowerBound} – {aiPrediction.upperBound} L/day • {aiPrediction.contributingFactors?.join(', ')}
                    </p>
                  </div>
                </>
              ) : (
                <p className="text-xs text-emerald-100/90 py-6">
                  Forecast unavailable (requires an active female animal with at least 5 milk production records).
                </p>
              )}
            </div>

            {/* AI Health Risk Score Card */}
            <div className="bg-white rounded-3xl p-6 border border-[#DDE5DE] shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[#17201A] font-bold text-sm">
                  <HeartPulse className="w-5 h-5 text-rose-500" />
                  <span>AI Health Risk Score</span>
                </div>
                {aiHealthRisk && (
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-black ${
                      aiHealthRisk.riskLevel === 'CRITICAL' || aiHealthRisk.riskLevel === 'HIGH'
                        ? 'bg-rose-100 text-rose-800 border border-rose-200'
                        : aiHealthRisk.riskLevel === 'MEDIUM'
                        ? 'bg-amber-100 text-amber-800 border border-amber-200'
                        : 'bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7]'
                    }`}
                  >
                    {aiHealthRisk.riskLevel} ({aiHealthRisk.score}/100)
                  </span>
                )}
              </div>

              {aiHealthRisk ? (
                <>
                  <div className="space-y-2 text-xs">
                    <p className="font-bold text-[#17201A]">Risk Assessment Factors:</p>
                    <ul className="space-y-1.5 text-[#647067]">
                      {aiHealthRisk.contributingFactors?.map((f: string, idx: number) => (
                        <li key={idx} className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="pt-2 text-[#17201A] font-semibold">
                      Action: {aiHealthRisk.recommendedAction}
                    </p>
                  </div>
                  <p className="text-[10px] text-[#647067] pt-2 border-t border-[#DDE5DE]">
                    * AI risk estimation provides automated decision support and is not a formal veterinary diagnosis.
                  </p>
                </>
              ) : (
                <p className="text-xs text-[#647067] py-6">Health risk estimation available for active animals only.</p>
              )}
            </div>

            {/* AI Feed Ration Optimization Card */}
            <div className="bg-white rounded-3xl p-6 border border-[#DDE5DE] shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[#17201A] font-bold text-sm">
                  <Wheat className="w-5 h-5 text-amber-600" />
                  <span>AI Feed Optimization</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                  Daily Ration
                </span>
              </div>

              {aiFeedRec ? (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 bg-[#F6F8F5] rounded-xl border border-[#DDE5DE]">
                      <p className="text-[10px] text-[#647067] font-bold">Green Fodder</p>
                      <p className="text-sm font-black text-[#15803D]">{aiFeedRec.recommendedGreenFodderKg} Kg</p>
                    </div>
                    <div className="p-2.5 bg-[#F6F8F5] rounded-xl border border-[#DDE5DE]">
                      <p className="text-[10px] text-[#647067] font-bold">Dry Fodder</p>
                      <p className="text-sm font-black text-[#17201A]">{aiFeedRec.recommendedDryFodderKg} Kg</p>
                    </div>
                    <div className="p-2.5 bg-[#F6F8F5] rounded-xl border border-[#DDE5DE]">
                      <p className="text-[10px] text-[#647067] font-bold">Concentrate</p>
                      <p className="text-sm font-black text-amber-700">{aiFeedRec.recommendedConcentrateKg} Kg</p>
                    </div>
                  </div>
                  <div className="p-3 bg-[#F0FDF4] rounded-xl border border-[#DCFCE7] flex justify-between items-center">
                    <span className="text-[#15803D] font-bold">Estimated Daily Cost</span>
                    <span className="text-sm font-black text-[#15803D]">{formatCurrency(aiFeedRec.estimatedDailyCost)}</span>
                  </div>
                  <p className="text-[11px] text-[#647067]">
                    Based on {animal.weight} Kg body weight and {aiFeedRec.currentProduction} L/day average milk yield.
                  </p>
                </div>
              ) : (
                <p className="text-xs text-[#647067] py-6">Feed optimization available for active animals only.</p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'Health' && (
          <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs space-y-4">
            <h3 className="text-base font-bold text-[#17201A]">Medical History</h3>
            {!animal.healthRecords || animal.healthRecords.length === 0 ? (
              <p className="text-xs text-[#647067] py-6 text-center">No medical health records logged.</p>
            ) : (
              <div className="space-y-3">
                {animal.healthRecords.map((h) => (
                  <div key={h.id} className="p-4 bg-[#F6F8F5] rounded-xl border border-[#DDE5DE] space-y-1 text-xs">
                    <div className="flex justify-between font-bold text-[#17201A]">
                      <span>Condition: {h.condition}</span>
                      <span className="text-[#647067]">{formatDate(h.recordDate)}</span>
                    </div>
                    <p className="text-[#647067]">Diagnosis: {h.diagnosis}</p>
                    <p className="text-[#647067]">Treatment: {h.treatment} ({h.medicine})</p>
                    <p className="text-[10px] text-[#647067]">Veterinarian: {h.veterinarian}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'Vaccinations' && (
          <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs space-y-4">
            <h3 className="text-base font-bold text-[#17201A]">Vaccination History</h3>
            {!animal.vaccinations || animal.vaccinations.length === 0 ? (
              <p className="text-xs text-[#647067] py-6 text-center">No vaccination records logged.</p>
            ) : (
              <div className="space-y-3">
                {animal.vaccinations.map((v) => {
                  const isOverdue = new Date(v.nextDueDate) < new Date();
                  return (
                    <div key={v.id} className="p-4 bg-[#F6F8F5] rounded-xl border border-[#DDE5DE] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div>
                        <p className="font-bold text-[#17201A]">{v.vaccineName}</p>
                        <p className="text-[#647067]">Administered: {formatDate(v.vaccinationDate)} • Vet: {v.veterinarian}</p>
                      </div>
                      <div className="text-right">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${isOverdue ? 'bg-rose-100 text-rose-800' : 'bg-[#F0FDF4] text-[#15803D]'}`}>
                          Next Due: {formatDate(v.nextDueDate)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'Feed' && (
          <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs space-y-4">
            <h3 className="text-base font-bold text-[#17201A]">Recent Feed Logs</h3>
            {!animal.feedRecords || animal.feedRecords.length === 0 ? (
              <p className="text-xs text-[#647067] py-6 text-center">No feed logs recorded.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#DDE5DE] text-[#647067] uppercase text-[10px]">
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3">Type</th>
                      <th className="py-2 px-3">Quantity</th>
                      <th className="py-2 px-3">Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDE5DE]">
                    {animal.feedRecords.map((f) => (
                      <tr key={f.id}>
                        <td className="py-2.5 px-3 font-semibold">{formatDate(f.feedDate)}</td>
                        <td className="py-2.5 px-3">{f.feedType}</td>
                        <td className="py-2.5 px-3 font-bold">{f.quantityKg} Kg</td>
                        <td className="py-2.5 px-3 font-bold text-[#15803D]">{formatCurrency(f.cost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'Milk' && (
          <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs space-y-4">
            <h3 className="text-base font-bold text-[#17201A]">Recent Milk Production Logs</h3>
            {!animal.milkRecords || animal.milkRecords.length === 0 ? (
              <p className="text-xs text-[#647067] py-6 text-center">No milk production records logged.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#DDE5DE] text-[#647067] uppercase text-[10px]">
                      <th className="py-2 px-3">Date</th>
                      <th className="py-2 px-3">Morning</th>
                      <th className="py-2 px-3">Evening</th>
                      <th className="py-2 px-3">Total</th>
                      <th className="py-2 px-3">Quality</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DDE5DE]">
                    {animal.milkRecords.map((m) => (
                      <tr key={m.id}>
                        <td className="py-2.5 px-3 font-semibold">{formatDate(m.productionDate)}</td>
                        <td className="py-2.5 px-3">{m.morningLiters} L</td>
                        <td className="py-2.5 px-3">{m.eveningLiters} L</td>
                        <td className="py-2.5 px-3 font-bold text-[#15803D]">{m.totalLiters} L</td>
                        <td className="py-2.5 px-3">{m.quality}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'Breeding' && (
          <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs space-y-4">
            <h3 className="text-base font-bold text-[#17201A]">Breeding & Gestation History</h3>
            {!animal.breeding || animal.breeding.length === 0 ? (
              <p className="text-xs text-[#647067] py-6 text-center">No breeding records logged.</p>
            ) : (
              <div className="space-y-3">
                {animal.breeding.map((b) => (
                  <div key={b.id} className="p-4 bg-[#F6F8F5] rounded-xl border border-[#DDE5DE] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-bold text-[#17201A]">
                        {b.method} • Sire: {b.bullBreed}
                      </p>
                      <p className="text-[#647067]">
                        Breeding Date: {formatDate(b.breedingDate)}
                        {b.expectedDeliveryDate ? ` • Expected Delivery: ${formatDate(b.expectedDeliveryDate)}` : ''}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 w-fit">
                      {b.pregnancyStatus}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'Sales' && (
          <div className="bg-white rounded-2xl p-6 border border-[#DDE5DE] shadow-xs space-y-4">
            <h3 className="text-base font-bold text-[#17201A]">Sales Records</h3>
            {!animal.sales || animal.sales.length === 0 ? (
              <p className="text-xs text-[#647067] py-6 text-center">No sales transactions recorded for this animal.</p>
            ) : (
              <div className="space-y-3">
                {animal.sales.map((s) => (
                  <div key={s.id} className="p-4 bg-[#F6F8F5] rounded-xl border border-[#DDE5DE] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-bold text-[#17201A]">Buyer: {s.buyerName}</p>
                      <p className="text-[#647067]">
                        Sale Date: {formatDate(s.saleDate)} {s.reason ? `• ${s.reason}` : ''}
                      </p>
                    </div>
                    <span className="text-sm font-black text-[#15803D]">{formatCurrency(s.salePrice)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { animalService } from '../services/animalService';
import { Animal } from '../types';
import { formatDate, formatCurrency } from '../utils/formatters';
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
  Calendar,
  Weight,
  Tag,
  DollarSign,
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export const AnimalDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [animal, setAnimal] = useState<Animal | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    'Overview' | 'Health' | 'Vaccinations' | 'Feed' | 'Milk' | 'Breeding' | 'Sales'
  >('Overview');

  useEffect(() => {
    const fetchAnimal = async () => {
      if (!id) return;
      try {
        const res = await animalService.getAnimalById(parseInt(id, 10));
        if (res.success) setAnimal(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnimal();
  }, [id]);

  if (loading) {
    return <div className="py-20 text-center text-slate-400">Loading animal profile...</div>;
  }

  if (!animal) {
    return (
      <div className="py-20 text-center">
        <h3 className="text-lg font-bold text-slate-700">Animal Profile Not Found</h3>
        <button
          onClick={() => navigate('/animals')}
          className="mt-4 px-4 py-2 bg-emerald-600 text-white font-bold rounded-xl text-xs"
        >
          Back to Animals
        </button>
      </div>
    );
  }

  // Calculate age
  const dob = new Date(animal.dateOfBirth);
  const ageYears = Math.floor((new Date().getTime() - dob.getTime()) / (365.25 * 24 * 60 * 60 * 1000));

  // Prepare Milk Chart Data
  const milkChartData = animal.milkRecords
    ? [...animal.milkRecords].reverse().map((m) => ({
        date: m.productionDate.split('T')[0],
        morning: m.morningLiters,
        evening: m.eveningLiters,
        total: m.totalLiters,
      }))
    : [];

  const tabs = [
    { name: 'Overview', icon: Info },
    { name: 'Health', icon: HeartPulse },
    { name: 'Vaccinations', icon: Syringe },
    { name: 'Feed', icon: Wheat },
    { name: 'Milk', icon: Milk },
    { name: 'Breeding', icon: GitMerge },
    { name: 'Sales', icon: ShoppingCart },
  ];

  return (
    <div className="space-y-6">
      {/* Back button */}
      <button
        onClick={() => navigate('/animals')}
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-emerald-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Animals List</span>
      </button>

      {/* Header Profile Card */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-600 to-green-400 text-white flex items-center justify-center font-black text-xl shadow-lg shadow-emerald-900/30">
            {animal.tagNumber}
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-black text-slate-800 tracking-tight">{animal.name}</h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                  animal.status === 'ACTIVE'
                    ? 'bg-emerald-100 text-emerald-800'
                    : animal.status === 'SOLD'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {animal.status}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              {animal.breed} • {animal.species} • {animal.gender} • {animal.farm?.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 border-t md:border-t-0 md:border-l border-slate-100 pt-4 md:pt-0 md:pl-6 text-xs">
          <div>
            <p className="text-slate-400 font-bold uppercase text-[10px]">Age</p>
            <p className="font-extrabold text-slate-800 text-base">{ageYears} Years</p>
          </div>
          <div>
            <p className="text-slate-400 font-bold uppercase text-[10px]">Weight</p>
            <p className="font-extrabold text-slate-800 text-base">{animal.weight} Kg</p>
          </div>
          <div>
            <p className="text-slate-400 font-bold uppercase text-[10px]">Total Milk</p>
            <p className="font-extrabold text-emerald-600 text-base">
              {animal.milkRecords?.reduce((sum, m) => sum + m.totalLiters, 0).toFixed(1) || 0} L
            </p>
          </div>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="border-b border-slate-200 flex space-x-2 overflow-x-auto custom-scrollbar pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.name;
          return (
            <button
              key={tab.name}
              onClick={() => setActiveTab(tab.name as any)}
              className={`flex items-center gap-2 px-4 py-2.5 font-bold text-xs rounded-xl transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.name}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="animate-fade-in">
        {activeTab === 'Overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Basic Specifications</h3>
              <div className="flex justify-between text-xs py-1">
                <span className="text-slate-500">Tag Number</span>
                <span className="font-bold text-slate-800">{animal.tagNumber}</span>
              </div>
              <div className="flex justify-between text-xs py-1">
                <span className="text-slate-500">Species</span>
                <span className="font-bold text-slate-800">{animal.species}</span>
              </div>
              <div className="flex justify-between text-xs py-1">
                <span className="text-slate-500">Breed</span>
                <span className="font-bold text-slate-800">{animal.breed}</span>
              </div>
              <div className="flex justify-between text-xs py-1">
                <span className="text-slate-500">Gender</span>
                <span className="font-bold text-slate-800">{animal.gender}</span>
              </div>
              <div className="flex justify-between text-xs py-1">
                <span className="text-slate-500">Coat Color</span>
                <span className="font-bold text-slate-800">{animal.color}</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Physical & Acquisition</h3>
              <div className="flex justify-between text-xs py-1">
                <span className="text-slate-500">Date of Birth</span>
                <span className="font-bold text-slate-800">{formatDate(animal.dateOfBirth)}</span>
              </div>
              <div className="flex justify-between text-xs py-1">
                <span className="text-slate-500">Weight</span>
                <span className="font-bold text-slate-800">{animal.weight} Kg</span>
              </div>
              <div className="flex justify-between text-xs py-1">
                <span className="text-slate-500">Purchase Date</span>
                <span className="font-bold text-slate-800">{formatDate(animal.purchaseDate)}</span>
              </div>
              <div className="flex justify-between text-xs py-1">
                <span className="text-slate-500">Purchase Price</span>
                <span className="font-bold text-emerald-600">{formatCurrency(animal.purchasePrice)}</span>
              </div>
              <div className="flex justify-between text-xs py-1">
                <span className="text-slate-500">Current Status</span>
                <span className="font-extrabold text-slate-800">{animal.status}</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Farm Assignment</h3>
              <div className="flex justify-between text-xs py-1">
                <span className="text-slate-500">Farm Name</span>
                <span className="font-bold text-slate-800">{animal.farm?.name}</span>
              </div>
              <div className="flex justify-between text-xs py-1">
                <span className="text-slate-500">Location</span>
                <span className="font-bold text-slate-800">{animal.farm?.location}</span>
              </div>
              <div className="flex justify-between text-xs py-1">
                <span className="text-slate-500">District</span>
                <span className="font-bold text-slate-800">{animal.farm?.district}</span>
              </div>
              <div className="flex justify-between text-xs py-1">
                <span className="text-slate-500">State</span>
                <span className="font-bold text-slate-800">{animal.farm?.state}</span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Health' && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-100 font-bold text-sm text-slate-800">Clinical Health History</div>
            {!animal.healthRecords || animal.healthRecords.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-400">No health records logged for this animal.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {animal.healthRecords.map((h) => (
                  <div key={h.id} className="p-4 hover:bg-slate-50 flex flex-col sm:flex-row justify-between gap-3">
                    <div>
                      <span className="font-bold text-rose-600">{h.condition}</span>
                      <p className="text-slate-600 mt-1"><strong>Symptoms:</strong> {h.symptoms}</p>
                      <p className="text-slate-600"><strong>Treatment:</strong> {h.treatment} ({h.medicine})</p>
                      <p className="text-slate-400 text-[11px] mt-1">Vet: {h.veterinarian}</p>
                    </div>
                    <div className="text-right text-[11px] text-slate-400 font-semibold">{formatDate(h.recordDate)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'Vaccinations' && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-100 font-bold text-sm text-slate-800">Vaccination History</div>
            {!animal.vaccinations || animal.vaccinations.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-400">No vaccination records logged.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {animal.vaccinations.map((v) => (
                  <div key={v.id} className="p-4 hover:bg-slate-50 flex justify-between items-center">
                    <div>
                      <p className="font-bold text-slate-800">{v.vaccineName}</p>
                      <p className="text-slate-500 text-[11px]">Vet: {v.veterinarian} • Administered: {formatDate(v.vaccinationDate)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] uppercase font-bold text-slate-400">Next Booster Due</p>
                      <p className="font-bold text-emerald-600">{formatDate(v.nextDueDate)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'Feed' && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-100 font-bold text-sm text-slate-800">Feed Ration Logs</div>
            {!animal.feedRecords || animal.feedRecords.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-400">No feed records logged.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {animal.feedRecords.map((f) => (
                  <div key={f.id} className="p-4 hover:bg-slate-50 flex justify-between items-center">
                    <div>
                      <span className="font-bold text-slate-800">{f.feedType}</span>
                      <p className="text-slate-500 text-[11px]">Quantity: {f.quantityKg} Kg</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-amber-600">₹{f.cost}</p>
                      <p className="text-[10px] text-slate-400">{formatDate(f.feedDate)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'Milk' && (
          <div className="space-y-6">
            {milkChartData.length > 0 && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                <h3 className="text-base font-bold text-slate-800 mb-4">Milk Production Yield Curve (Liters)</h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={milkChartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} />
                      <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', color: '#fff', fontSize: '12px' }} />
                      <Line type="monotone" dataKey="total" stroke="#10b981" strokeWidth={3} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="p-4 border-b border-slate-100 font-bold text-sm text-slate-800">Milking Session Records</div>
              {!animal.milkRecords || animal.milkRecords.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-400">No milk production records logged.</p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {animal.milkRecords.map((m) => (
                    <div key={m.id} className="p-4 hover:bg-slate-50 flex justify-between items-center">
                      <div>
                        <p className="font-bold text-slate-800">Total: {m.totalLiters} L</p>
                        <p className="text-slate-500 text-[11px]">
                          Morning: {m.morningLiters} L | Evening: {m.eveningLiters} L | Quality: {m.quality}
                        </p>
                      </div>
                      <div className="text-right text-[11px] text-slate-400 font-semibold">
                        {formatDate(m.productionDate)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'Breeding' && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-100 font-bold text-sm text-slate-800">Breeding & Pregnancy Records</div>
            {!animal.breeding || animal.breeding.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-400">No breeding records logged.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {animal.breeding.map((b) => (
                  <div key={b.id} className="p-4 hover:bg-slate-50 flex justify-between items-center">
                    <div>
                      <p className="font-bold text-slate-800">{b.method} (Sire: {b.bullBreed})</p>
                      <p className="text-slate-500 text-[11px]">
                        Status: <strong className="text-purple-600">{b.pregnancyStatus}</strong> | Expected Delivery: {formatDate(b.expectedDeliveryDate)}
                      </p>
                    </div>
                    <div className="text-right text-[11px] text-slate-400 font-semibold">
                      Inseminated: {formatDate(b.breedingDate)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'Sales' && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-100 font-bold text-sm text-slate-800">Commercial Sale History</div>
            {!animal.sales || animal.sales.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-400">No sale records logged for this animal.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {animal.sales.map((s) => (
                  <div key={s.id} className="p-4 hover:bg-slate-50 flex justify-between items-center">
                    <div>
                      <p className="font-bold text-slate-800">Buyer: {s.buyerName}</p>
                      <p className="text-slate-500 text-[11px]">Reason: {s.reason}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-emerald-600 text-sm">{formatCurrency(s.salePrice)}</p>
                      <p className="text-[10px] text-slate-400">{formatDate(s.saleDate)}</p>
                    </div>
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

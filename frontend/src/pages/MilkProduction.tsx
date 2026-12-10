import React, { useEffect, useState } from 'react';
import { milkService } from '../services/milkService';
import { animalService } from '../services/animalService';
import { farmService } from '../services/farmService';
import { MilkProduction as IMilkProduction, Animal, Farm } from '../types';
import { Modal } from '../components/Modal';
import { formatDate } from '../utils/formatters';
import { Milk, Plus, Edit3, Trash2, Sun, Moon, Calendar, Award } from 'lucide-react';

export const MilkProduction: React.FC = () => {
  const [records, setRecords] = useState<IMilkProduction[]>([]);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [farmFilter, setFarmFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<IMilkProduction | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    animalId: 1,
    productionDate: new Date().toISOString().split('T')[0],
    morningLiters: 6.5,
    eveningLiters: 5.5,
    quality: 'EXCELLENT',
    notes: 'Standard morning/evening milking session',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const parsedFarm = farmFilter ? parseInt(farmFilter, 10) : undefined;
      const [mRes, animRes, farmRes] = await Promise.all([
        milkService.getAllMilk({ limit: 100, ...(parsedFarm ? { farmId: parsedFarm } : {}) }),
        animalService.getAnimals({ limit: 500, ...(parsedFarm ? { farmId: parsedFarm } : {}) }),
        farmService.getFarms(),
      ]);
      if (mRes.success) setRecords(mRes.data);
      if (farmRes.success) setFarms(farmRes.data);
      if (animRes.success) {
        const females = animRes.data.filter((a: Animal) => a.gender === 'FEMALE');
        setAnimals(females.length > 0 ? females : animRes.data);
        if (females.length > 0) setFormData((prev) => ({ ...prev, animalId: females[0].id }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [farmFilter]);

  // Automatic calculation display
  const computedTotalLiters = (formData.morningLiters || 0) + (formData.eveningLiters || 0);

  const totalLitersAll = records.reduce((sum, r) => sum + r.totalLiters, 0);
  const morningTotal = records.reduce((sum, r) => sum + r.morningLiters, 0);
  const eveningTotal = records.reduce((sum, r) => sum + r.eveningLiters, 0);

  const handleOpenAdd = () => {
    setEditingRecord(null);
    setFormData({
      animalId: animals[0]?.id || 1,
      productionDate: new Date().toISOString().split('T')[0],
      morningLiters: 7.0,
      eveningLiters: 6.0,
      quality: 'EXCELLENT',
      notes: 'Morning & evening milking',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (m: IMilkProduction) => {
    setEditingRecord(m);
    setFormData({
      animalId: m.animalId,
      productionDate: m.productionDate.split('T')[0],
      morningLiters: m.morningLiters,
      eveningLiters: m.eveningLiters,
      quality: m.quality || 'GOOD',
      notes: m.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRecord) {
        await milkService.updateMilk(editingRecord.id, formData);
      } else {
        await milkService.createMilk(formData.animalId, formData);
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error saving milk production record');
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this milk production entry?')) {
      try {
        await milkService.deleteMilk(id);
        fetchData();
      } catch (err: any) {
        alert(err.response?.data?.message || 'Error deleting entry');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Milk Production Records</h2>
          <p className="text-xs text-slate-500">Record morning & evening milking sessions with auto-calculated total yield</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={farmFilter}
            onChange={(e) => setFarmFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
          >
            <option value="">All Farms</option>
            {farms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
          <button
            onClick={handleOpenAdd}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-emerald-900/30 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Record Milking Session</span>
          </button>
        </div>
      </div>

      {/* Stats Header */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-100 text-emerald-800 rounded-xl">
            <Milk className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-bold uppercase">Total Recorded Yield</p>
            <p className="text-2xl font-black text-emerald-600">{totalLitersAll.toFixed(1)} L</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-100 text-amber-800 rounded-xl">
            <Sun className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-bold uppercase">Morning Yield</p>
            <p className="text-2xl font-black text-slate-800">{morningTotal.toFixed(1)} L</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-100 text-blue-800 rounded-xl">
            <Moon className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-bold uppercase">Evening Yield</p>
            <p className="text-2xl font-black text-slate-800">{eveningTotal.toFixed(1)} L</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400">Loading milk records...</div>
      ) : records.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <Milk className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">No Milk Records</h3>
          <p className="text-xs text-slate-400 mt-1">Start logging daily milk production above</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Animal Tag</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Morning Yield</th>
                  <th className="py-3 px-4">Evening Yield</th>
                  <th className="py-3 px-4">Total Liters</th>
                  <th className="py-3 px-4">Quality Grade</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-800">
                      {r.animal?.tagNumber} <span className="font-normal text-slate-500">({r.animal?.name})</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-semibold">{formatDate(r.productionDate)}</td>
                    <td className="py-3 px-4 text-slate-700 font-medium">{r.morningLiters} L</td>
                    <td className="py-3 px-4 text-slate-700 font-medium">{r.eveningLiters} L</td>
                    <td className="py-3 px-4 font-black text-emerald-600 text-sm">{r.totalLiters} L</td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                        {r.quality}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1">
                      <button
                        onClick={() => handleOpenEdit(r)}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(r.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRecord ? 'Edit Milking Entry' : 'Record Milking Entry'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select Animal</label>
              <select
                value={formData.animalId}
                onChange={(e) => setFormData({ ...formData, animalId: parseInt(e.target.value, 10) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                {animals.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.tagNumber} - {a.name} ({a.breed})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Production Date</label>
              <input
                type="date"
                required
                value={formData.productionDate}
                onChange={(e) => setFormData({ ...formData, productionDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Morning Liters</label>
              <input
                type="number"
                step="0.1"
                required
                value={formData.morningLiters}
                onChange={(e) => setFormData({ ...formData, morningLiters: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Evening Liters</label>
              <input
                type="number"
                step="0.1"
                required
                value={formData.eveningLiters}
                onChange={(e) => setFormData({ ...formData, eveningLiters: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Computed Total Box */}
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800">Auto-Calculated Total Liters:</span>
            <span className="text-base font-black text-emerald-700">{computedTotalLiters.toFixed(2)} Liters</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Milk Quality</label>
            <select
              value={formData.quality}
              onChange={(e) => setFormData({ ...formData, quality: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            >
              <option value="EXCELLENT">EXCELLENT (FAT {'>'} 4.5%)</option>
              <option value="GOOD">GOOD (FAT 3.8% - 4.5%)</option>
              <option value="AVERAGE">AVERAGE (FAT {'<'} 3.8%)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
            <input
              type="text"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Standard milking session"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-md shadow-emerald-900/30"
            >
              {editingRecord ? 'Save Changes' : 'Record Yield'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

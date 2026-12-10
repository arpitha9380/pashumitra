import React, { useEffect, useState } from 'react';
import { feedService } from '../services/feedService';
import { animalService } from '../services/animalService';
import { farmService } from '../services/farmService';
import { FeedRecord, Animal, Farm, FeedType } from '../types';
import { Modal } from '../components/Modal';
import { formatDate, formatCurrency } from '../utils/formatters';
import { Wheat, Plus, Edit3, Trash2, Calendar, DollarSign, Scale } from 'lucide-react';

export const Feed: React.FC = () => {
  const [records, setRecords] = useState<FeedRecord[]>([]);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [farmFilter, setFarmFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<FeedRecord | null>(null);

  const [formData, setFormData] = useState({
    animalId: 1,
    feedDate: new Date().toISOString().split('T')[0],
    feedType: 'GREEN_FODDER' as FeedType,
    quantityKg: 12.5,
    cost: 180,
    notes: 'Fresh Napier Grass & Maize Silage',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const parsedFarm = farmFilter ? parseInt(farmFilter, 10) : undefined;
      const [fRes, animRes, farmRes] = await Promise.all([
        feedService.getAllFeed({ limit: 100, ...(parsedFarm ? { farmId: parsedFarm } : {}) }),
        animalService.getAnimals({ limit: 500, ...(parsedFarm ? { farmId: parsedFarm } : {}) }),
        farmService.getFarms(),
      ]);
      if (fRes.success) setRecords(fRes.data);
      if (farmRes.success) setFarms(farmRes.data);
      if (animRes.success) {
        setAnimals(animRes.data);
        if (animRes.data.length > 0) setFormData((prev) => ({ ...prev, animalId: animRes.data[0].id }));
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

  const totalKg = records.reduce((sum, r) => sum + r.quantityKg, 0);
  const totalCost = records.reduce((sum, r) => sum + r.cost, 0);

  const handleOpenAdd = () => {
    setEditingRecord(null);
    setFormData({
      animalId: animals[0]?.id || 1,
      feedDate: new Date().toISOString().split('T')[0],
      feedType: 'GREEN_FODDER',
      quantityKg: 15,
      cost: 220,
      notes: 'Daily ration feed',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (f: FeedRecord) => {
    setEditingRecord(f);
    setFormData({
      animalId: f.animalId,
      feedDate: f.feedDate.split('T')[0],
      feedType: f.feedType,
      quantityKg: f.quantityKg,
      cost: f.cost,
      notes: f.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRecord) {
        await feedService.updateFeed(editingRecord.id, formData);
      } else {
        await feedService.createFeed(formData.animalId, formData);
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error saving feed record');
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this feed record?')) {
      try {
        await feedService.deleteFeed(id);
        fetchData();
      } catch (err: any) {
        alert(err.response?.data?.message || 'Error deleting record');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Feed & Ration Management</h2>
          <p className="text-xs text-slate-500">Record green fodder, dry fodder, concentrates & mineral mix costs</p>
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
            <span>Log Feed Entry</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-100 text-amber-800 rounded-xl">
            <Scale className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-bold uppercase">Total Feed Quantity</p>
            <p className="text-2xl font-black text-slate-800">{totalKg.toLocaleString()} Kg</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-100 text-emerald-800 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-bold uppercase">Total Feed Expense</p>
            <p className="text-2xl font-black text-emerald-600">{formatCurrency(totalCost)}</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400">Loading feed records...</div>
      ) : records.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <Wheat className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">No Feed Entries Logged</h3>
          <p className="text-xs text-slate-400 mt-1">Start tracking daily feed consumption by clicking above</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Animal Tag</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Feed Type</th>
                  <th className="py-3 px-4">Quantity (Kg)</th>
                  <th className="py-3 px-4">Total Cost</th>
                  <th className="py-3 px-4">Notes</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-800">
                      {r.animal?.tagNumber} <span className="font-normal text-slate-500">({r.animal?.name})</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{formatDate(r.feedDate)}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200">
                        {r.feedType}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-extrabold text-slate-800">{r.quantityKg} Kg</td>
                    <td className="py-3 px-4 font-extrabold text-emerald-600">₹{r.cost}</td>
                    <td className="py-3 px-4 text-slate-500 max-w-xs truncate">{r.notes || '—'}</td>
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
        title={editingRecord ? 'Edit Feed Entry' : 'Log Feed Entry'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Animal</label>
              <select
                value={formData.animalId}
                onChange={(e) => setFormData({ ...formData, animalId: parseInt(e.target.value, 10) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                {animals.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.tagNumber} - {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Feed Date</label>
              <input
                type="date"
                required
                value={formData.feedDate}
                onChange={(e) => setFormData({ ...formData, feedDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Feed Type</label>
              <select
                value={formData.feedType}
                onChange={(e) => setFormData({ ...formData, feedType: e.target.value as FeedType })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                <option value="GREEN_FODDER">GREEN FODDER</option>
                <option value="DRY_FODDER">DRY FODDER</option>
                <option value="CONCENTRATE">CONCENTRATE</option>
                <option value="MINERAL_MIX">MINERAL MIX</option>
                <option value="SILAGE">SILAGE</option>
                <option value="OTHER">OTHER</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity (Kg)</label>
              <input
                type="number"
                step="0.1"
                required
                value={formData.quantityKg}
                onChange={(e) => setFormData({ ...formData, quantityKg: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Cost (₹)</label>
              <input
                type="number"
                step="1"
                required
                value={formData.cost}
                onChange={(e) => setFormData({ ...formData, cost: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
            <input
              type="text"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Fresh maize silage"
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
              {editingRecord ? 'Save Changes' : 'Log Feed'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

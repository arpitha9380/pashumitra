import React, { useEffect, useState } from 'react';
import { breedingService } from '../services/breedingService';
import { animalService } from '../services/animalService';
import { farmService } from '../services/farmService';
import { BreedingRecord, Animal, Farm, BreedingMethod, PregnancyStatus } from '../types';
import { Modal } from '../components/Modal';
import { formatDate } from '../utils/formatters';
import { GitMerge, Plus, Edit3, Trash2, Baby, Calendar, CheckCircle2 } from 'lucide-react';

export const Breeding: React.FC = () => {
  const [records, setRecords] = useState<BreedingRecord[]>([]);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [farmFilter, setFarmFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<BreedingRecord | null>(null);

  const [formData, setFormData] = useState({
    animalId: 1,
    breedingDate: new Date().toISOString().split('T')[0],
    method: 'ARTIFICIAL_INSEMINATION' as BreedingMethod,
    bullBreed: 'Holstein Friesian',
    pregnancyStatus: 'CONFIRMED' as PregnancyStatus,
    expectedDeliveryDate: new Date(Date.now() + 280 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    actualDeliveryDate: '',
    offspringCount: 0,
    notes: 'Artificial Insemination via KMF Sire',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const parsedFarm = farmFilter ? parseInt(farmFilter, 10) : undefined;
      const [bRes, animRes, farmRes] = await Promise.all([
        breedingService.getAllBreeding(statusFilter, parsedFarm),
        animalService.getAnimals({ limit: 500, ...(parsedFarm ? { farmId: parsedFarm } : {}) }),
        farmService.getFarms(),
      ]);
      if (bRes.success) setRecords(bRes.data);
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
  }, [statusFilter, farmFilter]);

  const confirmedCount = records.filter((r) => r.pregnancyStatus === 'CONFIRMED').length;

  const handleOpenAdd = () => {
    setEditingRecord(null);
    setFormData({
      animalId: animals[0]?.id || 1,
      breedingDate: new Date().toISOString().split('T')[0],
      method: 'ARTIFICIAL_INSEMINATION',
      bullBreed: 'Holstein Friesian',
      pregnancyStatus: 'PENDING',
      expectedDeliveryDate: new Date(Date.now() + 280 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      actualDeliveryDate: '',
      offspringCount: 0,
      notes: 'Insemination record',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (b: BreedingRecord) => {
    setEditingRecord(b);
    setFormData({
      animalId: b.animalId,
      breedingDate: b.breedingDate.split('T')[0],
      method: b.method,
      bullBreed: b.bullBreed,
      pregnancyStatus: b.pregnancyStatus,
      expectedDeliveryDate: b.expectedDeliveryDate ? b.expectedDeliveryDate.split('T')[0] : '',
      actualDeliveryDate: b.actualDeliveryDate ? b.actualDeliveryDate.split('T')[0] : '',
      offspringCount: b.offspringCount || 0,
      notes: b.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRecord) {
        await breedingService.updateBreeding(editingRecord.id, formData);
      } else {
        await breedingService.createBreeding(formData.animalId, formData);
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error saving breeding record');
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this breeding record?')) {
      try {
        await breedingService.deleteBreeding(id);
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
          <h2 className="text-xl font-bold text-slate-800">Breeding & Pregnancy Management</h2>
          <p className="text-xs text-slate-500">Track artificial insemination, gestation status & expected delivery dates</p>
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
            <span>Record Insemination</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between">
        <div className="flex space-x-2 bg-slate-200/60 p-1 rounded-xl w-fit text-xs">
          <button
            onClick={() => setStatusFilter('')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
              statusFilter === '' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-600'
            }`}
          >
            All Records
          </button>
          <button
            onClick={() => setStatusFilter('CONFIRMED')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
              statusFilter === 'CONFIRMED' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-600'
            }`}
          >
            Confirmed Pregnant
          </button>
          <button
            onClick={() => setStatusFilter('PENDING')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
              statusFilter === 'PENDING' ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-600'
            }`}
          >
            Pending Check
          </button>
          <button
            onClick={() => setStatusFilter('DELIVERED')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all ${
              statusFilter === 'DELIVERED' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600'
            }`}
          >
            Delivered
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs font-bold text-purple-700 bg-purple-50 px-3 py-1.5 rounded-xl border border-purple-200">
          <Baby className="w-4 h-4" />
          <span>{confirmedCount} Confirmed Gestations</span>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400">Loading breeding records...</div>
      ) : records.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <GitMerge className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">No Breeding Records</h3>
          <p className="text-xs text-slate-400 mt-1">Click above to add a new insemination record</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Female Animal Tag</th>
                  <th className="py-3 px-4">Breeding Method</th>
                  <th className="py-3 px-4">Bull Breed</th>
                  <th className="py-3 px-4">Insemination Date</th>
                  <th className="py-3 px-4">Expected Delivery</th>
                  <th className="py-3 px-4">Pregnancy Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {records.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-800">
                      {b.animal?.tagNumber} <span className="font-normal text-slate-500">({b.animal?.name})</span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">{b.method}</td>
                    <td className="py-3 px-4 text-slate-600 font-semibold">{b.bullBreed}</td>
                    <td className="py-3 px-4 text-slate-600">{formatDate(b.breedingDate)}</td>
                    <td className="py-3 px-4 font-bold text-purple-700">{formatDate(b.expectedDeliveryDate)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded text-[10px] font-extrabold ${
                          b.pregnancyStatus === 'CONFIRMED'
                            ? 'bg-purple-100 text-purple-800'
                            : b.pregnancyStatus === 'DELIVERED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : b.pregnancyStatus === 'PENDING'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {b.pregnancyStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1">
                      <button
                        onClick={() => handleOpenEdit(b)}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(b.id)}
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
        title={editingRecord ? 'Edit Breeding Record' : 'Record Insemination'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Female Animal</label>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Breeding Date</label>
              <input
                type="date"
                required
                value={formData.breedingDate}
                onChange={(e) => setFormData({ ...formData, breedingDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Breeding Method</label>
              <select
                value={formData.method}
                onChange={(e) => setFormData({ ...formData, method: e.target.value as BreedingMethod })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                <option value="ARTIFICIAL_INSEMINATION">ARTIFICIAL INSEMINATION</option>
                <option value="NATURAL">NATURAL</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bull Breed (Sire)</label>
              <input
                type="text"
                required
                value={formData.bullBreed}
                onChange={(e) => setFormData({ ...formData, bullBreed: e.target.value })}
                placeholder="Holstein Friesian"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pregnancy Status</label>
              <select
                value={formData.pregnancyStatus}
                onChange={(e) => setFormData({ ...formData, pregnancyStatus: e.target.value as PregnancyStatus })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                <option value="PENDING">PENDING</option>
                <option value="CONFIRMED">CONFIRMED</option>
                <option value="DELIVERED">DELIVERED</option>
                <option value="NOT_PREGNANT">NOT PREGNANT</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Expected Delivery Date</label>
              <input
                type="date"
                value={formData.expectedDeliveryDate}
                onChange={(e) => setFormData({ ...formData, expectedDeliveryDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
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
              {editingRecord ? 'Save Changes' : 'Record Breeding'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { vaccinationService } from '../services/vaccinationService';
import { animalService } from '../services/animalService';
import { farmService } from '../services/farmService';
import { Vaccination, Animal, Farm } from '../types';
import { Modal } from '../components/Modal';
import { formatDate } from '../utils/formatters';
import { Syringe, Plus, Edit3, Trash2, Calendar, AlertCircle, CheckCircle2 } from 'lucide-react';

export const Vaccinations: React.FC = () => {
  const [records, setRecords] = useState<Vaccination[]>([]);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [farmFilter, setFarmFilter] = useState('');
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'overdue'>('all');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<Vaccination | null>(null);

  const [formData, setFormData] = useState({
    animalId: 1,
    vaccineName: 'FMD (Foot & Mouth)',
    vaccinationDate: new Date().toISOString().split('T')[0],
    nextDueDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    veterinarian: 'Dr. Anand Kumar',
    notes: 'Routine bi-annual booster',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const parsedFarm = farmFilter ? parseInt(farmFilter, 10) : undefined;
      const [vRes, animRes, farmRes] = await Promise.all([
        vaccinationService.getAllVaccinations(filter, parsedFarm),
        animalService.getAnimals({ limit: 500, ...(parsedFarm ? { farmId: parsedFarm } : {}) }),
        farmService.getFarms(),
      ]);
      if (vRes.success) setRecords(vRes.data);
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
  }, [filter, farmFilter]);

  const handleOpenAdd = () => {
    setEditingRecord(null);
    setFormData({
      animalId: animals[0]?.id || 1,
      vaccineName: 'FMD (Foot & Mouth)',
      vaccinationDate: new Date().toISOString().split('T')[0],
      nextDueDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      veterinarian: 'Dr. Anand Kumar',
      notes: 'Routine bi-annual booster',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (v: Vaccination) => {
    setEditingRecord(v);
    setFormData({
      animalId: v.animalId,
      vaccineName: v.vaccineName,
      vaccinationDate: v.vaccinationDate.split('T')[0],
      nextDueDate: v.nextDueDate.split('T')[0],
      veterinarian: v.veterinarian,
      notes: v.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRecord) {
        await vaccinationService.updateVaccination(editingRecord.id, formData);
      } else {
        await vaccinationService.createVaccination(formData.animalId, formData);
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error saving vaccination record');
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this vaccination record?')) {
      try {
        await vaccinationService.deleteVaccination(id);
        fetchData();
      } catch (err: any) {
        alert(err.response?.data?.message || 'Error deleting record');
      }
    }
  };

  const now = new Date();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Vaccination Management</h2>
          <p className="text-xs text-slate-500">Track immunization schedules, booster due dates & overdue alerts</p>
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
            <span>Record Vaccination</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex space-x-2 bg-slate-200/60 p-1 rounded-xl w-fit">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
            filter === 'all' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          All Records
        </button>
        <button
          onClick={() => setFilter('upcoming')}
          className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
            filter === 'upcoming' ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Due Soon (30 Days)
        </button>
        <button
          onClick={() => setFilter('overdue')}
          className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
            filter === 'overdue' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Overdue Boosters
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400">Loading vaccinations...</div>
      ) : records.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <Syringe className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">No Vaccinations Found</h3>
          <p className="text-xs text-slate-400 mt-1">No records match the current filter criteria</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Animal Tag</th>
                  <th className="py-3 px-4">Vaccine Name</th>
                  <th className="py-3 px-4">Administered Date</th>
                  <th className="py-3 px-4">Next Due Date</th>
                  <th className="py-3 px-4">Veterinarian</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {records.map((v) => {
                  const dueDate = new Date(v.nextDueDate);
                  const isOverdue = dueDate < now;
                  return (
                    <tr key={v.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-800">
                        {v.animal?.tagNumber} <span className="font-normal text-slate-500">({v.animal?.name})</span>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-700">{v.vaccineName}</td>
                      <td className="py-3 px-4 text-slate-600">{formatDate(v.vaccinationDate)}</td>
                      <td className="py-3 px-4 font-extrabold text-slate-800">{formatDate(v.nextDueDate)}</td>
                      <td className="py-3 px-4 text-slate-600">{v.veterinarian}</td>
                      <td className="py-3 px-4">
                        {isOverdue ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800">
                            <AlertCircle className="w-3 h-3" /> Overdue
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                            <CheckCircle2 className="w-3 h-3" /> Up to Date
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right space-x-1">
                        <button
                          onClick={() => handleOpenEdit(v)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(v.id)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRecord ? 'Edit Vaccination' : 'Record Vaccination'}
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Vaccine Name</label>
              <input
                type="text"
                required
                value={formData.vaccineName}
                onChange={(e) => setFormData({ ...formData, vaccineName: e.target.value })}
                placeholder="FMD (Foot & Mouth)"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Vaccination Date</label>
              <input
                type="date"
                required
                value={formData.vaccinationDate}
                onChange={(e) => setFormData({ ...formData, vaccinationDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Next Booster Due Date</label>
              <input
                type="date"
                required
                value={formData.nextDueDate}
                onChange={(e) => setFormData({ ...formData, nextDueDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Veterinarian</label>
            <input
              type="text"
              required
              value={formData.veterinarian}
              onChange={(e) => setFormData({ ...formData, veterinarian: e.target.value })}
              placeholder="Dr. Anand Kumar"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
            <input
              type="text"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Routine annual booster"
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
              {editingRecord ? 'Save Changes' : 'Record Vaccination'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

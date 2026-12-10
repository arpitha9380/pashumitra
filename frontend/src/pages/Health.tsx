import React, { useEffect, useState } from 'react';
import { healthService } from '../services/healthService';
import { animalService } from '../services/animalService';
import { farmService } from '../services/farmService';
import { HealthRecord, Animal, Farm } from '../types';
import { Modal } from '../components/Modal';
import { formatDate } from '../utils/formatters';
import { HeartPulse, Plus, Edit3, Trash2, Search, UserCheck } from 'lucide-react';

export const Health: React.FC = () => {
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [farmFilter, setFarmFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<HealthRecord | null>(null);

  const [formData, setFormData] = useState({
    animalId: 1,
    recordDate: new Date().toISOString().split('T')[0],
    condition: '',
    symptoms: '',
    diagnosis: '',
    treatment: '',
    medicine: '',
    veterinarian: 'Dr. K. S. Rao',
    notes: '',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const parsedFarm = farmFilter ? parseInt(farmFilter, 10) : undefined;
      const [recRes, animRes, farmRes] = await Promise.all([
        healthService.getAllHealthRecords(parsedFarm),
        animalService.getAnimals({ limit: 500, ...(parsedFarm ? { farmId: parsedFarm } : {}) }),
        farmService.getFarms(),
      ]);
      if (recRes.success) setRecords(recRes.data);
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

  const handleOpenAdd = () => {
    setEditingRecord(null);
    setFormData({
      animalId: animals[0]?.id || 1,
      recordDate: new Date().toISOString().split('T')[0],
      condition: 'Mastitis',
      symptoms: 'Swollen udder, reduced milk output',
      diagnosis: 'Acute bacterial mastitis',
      treatment: 'Intramammary infusion & antibiotics',
      medicine: 'Ceftiofur Sodium',
      veterinarian: 'Dr. K. S. Rao',
      notes: 'Monitored daily',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (rec: HealthRecord) => {
    setEditingRecord(rec);
    setFormData({
      animalId: rec.animalId,
      recordDate: rec.recordDate.split('T')[0],
      condition: rec.condition,
      symptoms: rec.symptoms,
      diagnosis: rec.diagnosis,
      treatment: rec.treatment,
      medicine: rec.medicine,
      veterinarian: rec.veterinarian,
      notes: rec.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRecord) {
        await healthService.updateHealthRecord(editingRecord.id, formData);
      } else {
        await healthService.createHealthRecord(formData.animalId, formData);
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error saving health record');
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this health record?')) {
      try {
        await healthService.deleteHealthRecord(id);
        fetchData();
      } catch (err: any) {
        alert(err.response?.data?.message || 'Error deleting health record');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Veterinary & Health Records</h2>
          <p className="text-xs text-slate-500">Track cattle illnesses, diagnosis, medicine & veterinary care</p>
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
            <span>Add Health Record</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400">Loading health records...</div>
      ) : records.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <HeartPulse className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">No Health Records</h3>
          <p className="text-xs text-slate-400 mt-1">Click above to log your first medical record</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Animal Tag</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Condition & Diagnosis</th>
                  <th className="py-3 px-4">Symptoms</th>
                  <th className="py-3 px-4">Treatment & Medicine</th>
                  <th className="py-3 px-4">Veterinarian</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-800">
                      {r.animal?.tagNumber} <span className="font-normal text-slate-500">({r.animal?.name})</span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-semibold">{formatDate(r.recordDate)}</td>
                    <td className="py-3 px-4">
                      <p className="font-bold text-rose-600">{r.condition}</p>
                      <p className="text-[11px] text-slate-500">{r.diagnosis}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate">{r.symptoms}</td>
                    <td className="py-3 px-4 text-slate-700">
                      <p className="font-medium">{r.treatment}</p>
                      <p className="text-[10px] text-emerald-600 font-semibold">{r.medicine}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600 font-medium">{r.veterinarian}</td>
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

      {/* Modal Form */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRecord ? 'Edit Health Record' : 'Add Health Record'}
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Animal Tag</label>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Record Date</label>
              <input
                type="date"
                required
                value={formData.recordDate}
                onChange={(e) => setFormData({ ...formData, recordDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Condition / Disease</label>
              <input
                type="text"
                required
                value={formData.condition}
                onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                placeholder="Mastitis"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Veterinarian</label>
              <input
                type="text"
                required
                value={formData.veterinarian}
                onChange={(e) => setFormData({ ...formData, veterinarian: e.target.value })}
                placeholder="Dr. K. S. Rao"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Observed Symptoms</label>
            <input
              type="text"
              required
              value={formData.symptoms}
              onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
              placeholder="Reduced milk output, fever, loss of appetite"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Diagnosis</label>
              <input
                type="text"
                required
                value={formData.diagnosis}
                onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
                placeholder="Confirmed Mastitis"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Medicine Prescribed</label>
              <input
                type="text"
                required
                value={formData.medicine}
                onChange={(e) => setFormData({ ...formData, medicine: e.target.value })}
                placeholder="Amoxicillin 250mg"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Treatment Plan</label>
            <input
              type="text"
              required
              value={formData.treatment}
              onChange={(e) => setFormData({ ...formData, treatment: e.target.value })}
              placeholder="Injectable antibiotic course for 3 days"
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
              {editingRecord ? 'Save Changes' : 'Create Record'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

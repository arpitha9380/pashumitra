import React, { useEffect, useState } from 'react';
import { salesService } from '../services/salesService';
import { animalService } from '../services/animalService';
import { farmService } from '../services/farmService';
import { AnimalSale, Animal, Farm } from '../types';
import { Modal } from '../components/Modal';
import { formatDate, formatCurrency } from '../utils/formatters';
import { ShoppingCart, Plus, DollarSign, UserCheck, Tag } from 'lucide-react';

export const Sales: React.FC = () => {
  const [sales, setSales] = useState<AnimalSale[]>([]);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [farmFilter, setFarmFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    animalId: 1,
    saleDate: new Date().toISOString().split('T')[0],
    buyerName: 'Karnatka Milk Federation (KMF)',
    salePrice: 75000,
    reason: 'Herd size optimization & commercial trade',
    notes: 'Full payment received via bank transfer',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const parsedFarm = farmFilter ? parseInt(farmFilter, 10) : undefined;
      const [sRes, animRes, farmRes] = await Promise.all([
        salesService.getSales(parsedFarm),
        animalService.getAnimals({ status: 'ACTIVE', limit: 500, ...(parsedFarm ? { farmId: parsedFarm } : {}) }),
        farmService.getFarms(),
      ]);
      if (sRes.success) setSales(sRes.data);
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

  const totalRevenue = sales.reduce((sum, s) => sum + s.salePrice, 0);

  const handleOpenAdd = () => {
    if (animals.length === 0) {
      alert('No active animals available to sell.');
      return;
    }
    setFormData({
      animalId: animals[0].id,
      saleDate: new Date().toISOString().split('T')[0],
      buyerName: 'Karnatka Milk Federation (KMF)',
      salePrice: 85000,
      reason: 'Herd size management & commercial sale',
      notes: 'Payment settled',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await salesService.createSale(formData);
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error recording sale');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Commercial Animal Sales</h2>
          <p className="text-xs text-slate-500">Record animal sales, buyer details & automatically update animal status to SOLD</p>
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
            <span>Record Animal Sale</span>
          </button>
        </div>
      </div>

      {/* Revenue Card */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-emerald-100 text-emerald-800 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-bold uppercase">Total Revenue from Sales</p>
            <p className="text-2xl font-black text-emerald-600">{formatCurrency(totalRevenue)}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400 font-bold uppercase">Total Animals Sold</p>
          <p className="text-2xl font-black text-slate-800">{sales.length}</p>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400">Loading sales records...</div>
      ) : sales.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <ShoppingCart className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">No Sales Recorded</h3>
          <p className="text-xs text-slate-400 mt-1">Record animal transactions when selling livestock</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Sale Date</th>
                  <th className="py-3 px-4">Animal Tag</th>
                  <th className="py-3 px-4">Buyer Name</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Sale Price</th>
                  <th className="py-3 px-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {sales.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 text-slate-600 font-semibold">{formatDate(s.saleDate)}</td>
                    <td className="py-3 px-4 font-bold text-slate-800">
                      {s.animal?.tagNumber} <span className="font-normal text-slate-500">({s.animal?.name})</span>
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-700">{s.buyerName}</td>
                    <td className="py-3 px-4 text-slate-600">{s.reason || 'Commercial Sale'}</td>
                    <td className="py-3 px-4 font-black text-emerald-600 text-sm">{formatCurrency(s.salePrice)}</td>
                    <td className="py-3 px-4 text-slate-500 max-w-xs truncate">{s.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Record Animal Sale">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select Animal to Sell</label>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Sale Date</label>
              <input
                type="date"
                required
                value={formData.saleDate}
                onChange={(e) => setFormData({ ...formData, saleDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Buyer Name / Agency</label>
              <input
                type="text"
                required
                value={formData.buyerName}
                onChange={(e) => setFormData({ ...formData, buyerName: e.target.value })}
                placeholder="Karnatka Milk Federation (KMF)"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Sale Price (₹)</label>
              <input
                type="number"
                required
                value={formData.salePrice}
                onChange={(e) => setFormData({ ...formData, salePrice: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reason for Sale</label>
            <input
              type="text"
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              placeholder="Herd size optimization & commercial trading"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Payment & Additional Notes</label>
            <input
              type="text"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Bank wire transfer completed"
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
              Confirm Sale & Mark Status SOLD
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

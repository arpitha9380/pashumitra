import React, { useEffect, useState } from 'react';
import { expenseService } from '../services/expenseService';
import { farmService } from '../services/farmService';
import { Expense, Farm, ExpenseCategory } from '../types';
import { Modal } from '../components/Modal';
import { formatDate, formatCurrency } from '../utils/formatters';
import { Receipt, Plus, Edit3, Trash2, Filter, DollarSign } from 'lucide-react';

export const Expenses: React.FC = () => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [farmFilter, setFarmFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const [formData, setFormData] = useState({
    farmId: 1,
    expenseDate: new Date().toISOString().split('T')[0],
    category: 'FEED' as ExpenseCategory,
    description: '',
    amount: 5000,
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [expRes, farmRes] = await Promise.all([
        expenseService.getExpenses({ category: categoryFilter || undefined, farmId: farmFilter || undefined }),
        farmService.getFarms(),
      ]);
      if (expRes.success) setExpenses(expRes.data);
      if (farmRes.success) {
        setFarms(farmRes.data);
        if (farmRes.data.length > 0) setFormData((prev) => ({ ...prev, farmId: farmRes.data[0].id }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [categoryFilter, farmFilter]);

  const totalAmount = expenses.reduce((sum, e) => sum + e.amount, 0);

  const handleOpenAdd = () => {
    setEditingExpense(null);
    setFormData({
      farmId: farms[0]?.id || 1,
      expenseDate: new Date().toISOString().split('T')[0],
      category: 'FEED',
      description: 'Napier fodder & mineral mixture purchase',
      amount: 4500,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (e: Expense) => {
    setEditingExpense(e);
    setFormData({
      farmId: e.farmId,
      expenseDate: e.expenseDate.split('T')[0],
      category: e.category,
      description: e.description,
      amount: e.amount,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingExpense) {
        await expenseService.updateExpense(editingExpense.id, formData);
      } else {
        await expenseService.createExpense(formData);
      }
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error saving expense record');
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Delete this expense entry?')) {
      try {
        await expenseService.deleteExpense(id);
        fetchData();
      } catch (err: any) {
        alert(err.response?.data?.message || 'Error deleting expense');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Farm Expense Management</h2>
          <p className="text-xs text-slate-500">Track operations cost, labour, utilities, veterinary, transport & fodder</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-emerald-900/30 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Expense</span>
        </button>
      </div>

      {/* Filter & Summary Header */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
          >
            <option value="">All Categories</option>
            <option value="FEED">FEED</option>
            <option value="MEDICINE">MEDICINE</option>
            <option value="VACCINATION">VACCINATION</option>
            <option value="LABOUR">LABOUR</option>
            <option value="ELECTRICITY">ELECTRICITY</option>
            <option value="WATER">WATER</option>
            <option value="EQUIPMENT">EQUIPMENT</option>
            <option value="VETERINARY">VETERINARY</option>
            <option value="TRANSPORT">TRANSPORT</option>
            <option value="OTHER">OTHER</option>
          </select>

          <select
            value={farmFilter}
            onChange={(e) => setFarmFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
          >
            <option value="">All Farms</option>
            {farms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3 bg-rose-50 border border-rose-200 px-4 py-2 rounded-xl text-xs font-bold text-rose-800">
          <span>Total Filtered Expense:</span>
          <span className="text-base font-black">{formatCurrency(totalAmount)}</span>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-400">Loading expenses...</div>
      ) : expenses.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
          <Receipt className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">No Expenses Found</h3>
          <p className="text-xs text-slate-400 mt-1">Start tracking your farm expenses above</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Farm</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {expenses.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 text-slate-600 font-semibold">{formatDate(e.expenseDate)}</td>
                    <td className="py-3 px-4 font-bold text-slate-800">{e.farm?.name}</td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-extrabold bg-rose-100 text-rose-800">
                        {e.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-sm truncate">{e.description}</td>
                    <td className="py-3 px-4 font-black text-rose-600 text-sm">{formatCurrency(e.amount)}</td>
                    <td className="py-3 px-4 text-right space-x-1">
                      <button
                        onClick={() => handleOpenEdit(e)}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(e.id)}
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
        title={editingExpense ? 'Edit Expense Record' : 'Record Farm Expense'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Farm</label>
              <select
                value={formData.farmId}
                onChange={(e) => setFormData({ ...formData, farmId: parseInt(e.target.value, 10) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.district})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Expense Date</label>
              <input
                type="date"
                required
                value={formData.expenseDate}
                onChange={(e) => setFormData({ ...formData, expenseDate: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as ExpenseCategory })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              >
                <option value="FEED">FEED</option>
                <option value="MEDICINE">MEDICINE</option>
                <option value="VACCINATION">VACCINATION</option>
                <option value="LABOUR">LABOUR</option>
                <option value="ELECTRICITY">ELECTRICITY</option>
                <option value="WATER">WATER</option>
                <option value="EQUIPMENT">EQUIPMENT</option>
                <option value="VETERINARY">VETERINARY</option>
                <option value="TRANSPORT">TRANSPORT</option>
                <option value="OTHER">OTHER</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (₹)</label>
              <input
                type="number"
                step="1"
                required
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
            <input
              type="text"
              required
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Fodder transport & labor charges"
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
              {editingExpense ? 'Save Changes' : 'Record Expense'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

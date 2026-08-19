import React, { useEffect, useState } from 'react';
import { farmService } from '../services/farmService';
import { Farm } from '../types';
import { Modal } from '../components/Modal';
import { SkeletonCard } from '../components/Skeletons';
import { EmptyState } from '../components/EmptyState';
import { Building2, Plus, Edit3, Trash2, MapPin } from 'lucide-react';

export const Farms: React.FC = () => {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFarm, setEditingFarm] = useState<Farm | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    location: '',
    district: '',
    state: '',
    pincode: '',
    totalArea: 10,
  });

  const fetchFarms = async () => {
    try {
      const res = await farmService.getFarms();
      if (res.success) setFarms(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFarms();
  }, []);

  const handleOpenAdd = () => {
    setEditingFarm(null);
    setFormData({ name: '', location: '', district: 'Mysuru', state: 'Karnataka', pincode: '570001', totalArea: 15 });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (farm: Farm) => {
    setEditingFarm(farm);
    setFormData({
      name: farm.name,
      location: farm.location,
      district: farm.district,
      state: farm.state,
      pincode: farm.pincode,
      totalArea: farm.totalArea,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingFarm) {
        await farmService.updateFarm(editingFarm.id, formData);
      } else {
        await farmService.createFarm(formData);
      }
      setIsModalOpen(false);
      fetchFarms();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error saving farm');
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this farm? All associated animals and records will be deleted.')) {
      try {
        await farmService.deleteFarm(id);
        fetchFarms();
      } catch (err: any) {
        alert(err.response?.data?.message || 'Error deleting farm');
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#17201A]">Farm Locations</h2>
          <p className="text-xs text-[#647067]">Manage your registered PashuMitra farm properties and acreage</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-[#15803D] hover:bg-[#166534] text-white font-bold rounded-xl text-xs shadow-xs transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Farm</span>
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : farms.length === 0 ? (
        <EmptyState
          title="No Farms Configured"
          description="Start managing your dairy operations by creating your first farm location."
          actionLabel="Add New Farm"
          onAction={handleOpenAdd}
          icon={<Building2 className="w-8 h-8" />}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {farms.map((farm) => (
            <div key={farm.id} className="bg-white rounded-2xl border border-[#DDE5DE] p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start mb-3">
                  <div className="p-3 rounded-xl bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7]">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(farm)}
                      className="p-1.5 rounded-lg text-[#647067] hover:text-[#17201A] hover:bg-slate-100"
                      title="Edit Farm"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(farm.id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                      title="Delete Farm"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <h3 className="text-lg font-bold text-[#17201A] tracking-tight">{farm.name}</h3>
                <div className="flex items-center gap-1.5 text-xs text-[#647067] mt-1">
                  <MapPin className="w-3.5 h-3.5 text-[#15803D]" />
                  <span>{farm.location}, {farm.district}, {farm.state} - {farm.pincode}</span>
                </div>

                <div className="mt-4 pt-4 border-t border-[#DDE5DE] grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="p-2 rounded-xl bg-[#F6F8F5]">
                    <p className="text-[#647067] text-[10px] uppercase font-bold">Total Area</p>
                    <p className="font-bold text-[#17201A] mt-0.5">{farm.totalArea} Acres</p>
                  </div>
                  <div className="p-2 rounded-xl bg-[#F6F8F5]">
                    <p className="text-[#647067] text-[10px] uppercase font-bold">Animals</p>
                    <p className="font-bold text-[#15803D] mt-0.5">{farm._count?.animals || 0}</p>
                  </div>
                  <div className="p-2 rounded-xl bg-[#F6F8F5]">
                    <p className="text-[#647067] text-[10px] uppercase font-bold">Expenses</p>
                    <p className="font-bold text-[#17201A] mt-0.5">{farm._count?.expenses || 0}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Farm Modal Form */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingFarm ? 'Edit Farm Location' : 'Register New Farm'}
        subtitle="Update details of this farm location."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#17201A] mb-1.5">Farm Name *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Cauvery River Cattle Farm"
              className="w-full px-3.5 py-2.5 bg-white border border-[#DDE5DE] rounded-xl text-sm text-[#17201A] focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#17201A] mb-1.5">Address / Location *</label>
            <input
              type="text"
              required
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              placeholder="Srirangapatna Bypass"
              className="w-full px-3.5 py-2.5 bg-white border border-[#DDE5DE] rounded-xl text-sm text-[#17201A] focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1.5">District</label>
              <input
                type="text"
                required
                value={formData.district}
                onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                placeholder="Mandya"
                className="w-full px-3.5 py-2.5 bg-white border border-[#DDE5DE] rounded-xl text-sm text-[#17201A] focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1.5">State</label>
              <input
                type="text"
                required
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                placeholder="Karnataka"
                className="w-full px-3.5 py-2.5 bg-white border border-[#DDE5DE] rounded-xl text-sm text-[#17201A] focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1.5">Pincode</label>
              <input
                type="text"
                required
                value={formData.pincode}
                onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                placeholder="571401"
                className="w-full px-3.5 py-2.5 bg-white border border-[#DDE5DE] rounded-xl text-sm text-[#17201A] focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1.5">Total Area (Acres)</label>
              <input
                type="number"
                step="0.1"
                required
                value={formData.totalArea}
                onChange={(e) => setFormData({ ...formData, totalArea: parseFloat(e.target.value) || 0 })}
                className="w-full px-3.5 py-2.5 bg-white border border-[#DDE5DE] rounded-xl text-sm text-[#17201A] focus:ring-2 focus:ring-[#15803D]/20 focus:border-[#15803D] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-[#DDE5DE]">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-[#DDE5DE] text-[#647067] hover:bg-[#F6F8F5] text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2.5 bg-[#15803D] hover:bg-[#166534] text-white font-bold rounded-xl text-xs shadow-xs"
            >
              {editingFarm ? 'Save Changes' : 'Create Farm'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

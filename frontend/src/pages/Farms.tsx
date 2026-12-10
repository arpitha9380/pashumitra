import React, { useEffect, useState } from 'react';
import { farmService } from '../services/farmService';
import { adminService } from '../services/adminService';
import { useAuth } from '../context/AuthContext';
import { Farm } from '../types';
import { Modal } from '../components/Modal';
import { SkeletonCard } from '../components/Skeletons';
import { EmptyState } from '../components/EmptyState';
import { Building2, Plus, Edit3, Trash2, MapPin, UserPlus, Users, Camera, IndianRupee } from 'lucide-react';

export const Farms: React.FC = () => {
  const { user } = useAuth();
  const [farms, setFarms] = useState<Farm[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFarm, setEditingFarm] = useState<Farm | null>(null);
  const [assignModalFarm, setAssignModalFarm] = useState<Farm | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    location: '',
    district: '',
    state: '',
    pincode: '',
    totalArea: 10,
    milkPricePerLiter: 50,
  });

  const [assignForm, setAssignForm] = useState({
    userEmail: '',
    role: 'FARM_MANAGER',
    canEditRecords: true,
    canManageStaff: true,
  });

  const canCreateFarms =
    user?.role === 'SUPER_ADMIN' ||
    user?.role === 'ADMIN' ||
    user?.role === 'FARM_OWNER' ||
    user?.role === 'MULTI_FARM_MANAGER' ||
    user?.role === 'FARMER';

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
    setFormData({
      name: '',
      location: '',
      district: 'Mysuru',
      state: 'Karnataka',
      pincode: '570001',
      totalArea: 15,
      milkPricePerLiter: 50,
    });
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
      milkPricePerLiter: farm.milkPricePerLiter ?? 50,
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

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalFarm) return;
    try {
      await adminService.assignToFarm({
        farmId: assignModalFarm.id,
        ...assignForm,
      });
      setAssignForm({ userEmail: '', role: 'FARM_MANAGER', canEditRecords: true, canManageStaff: true });
      await fetchFarms();
      setAssignModalFarm(null);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error assigning manager');
    }
  };

  const handleRemoveAssignment = async (assignmentId: number) => {
    if (!window.confirm('Remove this user assignment from the farm?')) return;
    try {
      await adminService.removeAssignment(assignmentId);
      await fetchFarms();
      setAssignModalFarm(null);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error removing assignment');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#17201A]">Farm Locations & Permissions</h2>
          <p className="text-xs text-[#647067]">
            Manage your authorized dairy farms, per-farm milk selling prices, and assigned farm managers
          </p>
        </div>
        {canCreateFarms && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-[#15803D] hover:bg-[#166534] text-white font-bold rounded-xl text-xs shadow-xs transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Farm</span>
          </button>
        )}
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
          description={
            canCreateFarms
              ? 'Start managing your dairy operations by creating your first farm location.'
              : 'Ask your Farm Owner or Super Admin to assign you to a farm.'
          }
          actionLabel={canCreateFarms ? 'Add New Farm' : undefined}
          onAction={canCreateFarms ? handleOpenAdd : undefined}
          icon={<Building2 className="w-8 h-8" />}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {farms.map((farm) => {
            const isOwnerOrSuper =
              user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' || farm.userId === user?.id;

            return (
              <div
                key={farm.id}
                className="bg-white rounded-2xl border border-[#DDE5DE] p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <div className="p-3 rounded-xl bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7]">
                      <Building2 className="w-6 h-6" />
                    </div>
                    {isOwnerOrSuper && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setAssignModalFarm(farm)}
                          className="p-1.5 rounded-lg text-[#15803D] hover:bg-[#F0FDF4]"
                          title="Manage Assigned Managers/Supervisors"
                        >
                          <UserPlus className="w-4 h-4" />
                        </button>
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
                    )}
                  </div>

                  <h3 className="text-lg font-bold text-[#17201A] tracking-tight">{farm.name}</h3>
                  <div className="flex items-center gap-1.5 text-xs text-[#647067] mt-1">
                    <MapPin className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                    <span>
                      {farm.location}, {farm.district}, {farm.state} - {farm.pincode}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7] font-bold">
                      <IndianRupee className="w-3 h-3" />
                      {farm.milkPricePerLiter ?? 50} / Liter
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                      {farm.totalArea} Acres
                    </span>
                    {farm.user && (
                      <span className="text-[#647067] font-medium">Owner: {farm.user.name}</span>
                    )}
                  </div>

                  <div className="mt-4 pt-4 border-t border-[#DDE5DE] grid grid-cols-4 gap-2 text-center text-xs">
                    <div className="p-2 rounded-xl bg-[#F6F8F5]">
                      <p className="text-[#647067] text-[10px] uppercase font-bold">Animals</p>
                      <p className="font-bold text-[#15803D] mt-0.5">{farm._count?.animals || 0}</p>
                    </div>
                    <div className="p-2 rounded-xl bg-[#F6F8F5]">
                      <p className="text-[#647067] text-[10px] uppercase font-bold">Staff</p>
                      <p className="font-bold text-[#17201A] mt-0.5 flex items-center justify-center gap-1">
                        <Users className="w-3 h-3 text-[#647067]" />
                        {farm._count?.workforce || 0}
                      </p>
                    </div>
                    <div className="p-2 rounded-xl bg-[#F6F8F5]">
                      <p className="text-[#647067] text-[10px] uppercase font-bold">Photos</p>
                      <p className="font-bold text-[#17201A] mt-0.5 flex items-center justify-center gap-1">
                        <Camera className="w-3 h-3 text-[#647067]" />
                        {farm._count?.monitoringPhotos || 0}
                      </p>
                    </div>
                    <div className="p-2 rounded-xl bg-[#F6F8F5]">
                      <p className="text-[#647067] text-[10px] uppercase font-bold">Expenses</p>
                      <p className="font-bold text-[#17201A] mt-0.5">{farm._count?.expenses || 0}</p>
                    </div>
                  </div>
                </div>

                {farm.assignments && farm.assignments.length > 0 && (
                  <div className="pt-2 border-t border-[#DDE5DE] text-[11px] text-[#647067]">
                    <span className="font-bold text-[#17201A]">Assigned: </span>
                    {farm.assignments.map((a) => `${a.user?.name} (${a.role})`).join(', ')}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Farm Modal Form */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingFarm ? 'Edit Farm Location & Pricing' : 'Register New Farm'}
        subtitle="Configure location details and farm-specific milk selling price."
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
              className="w-full px-3.5 py-2.5 bg-white border border-[#DDE5DE] rounded-xl text-sm"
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
              className="w-full px-3.5 py-2.5 bg-white border border-[#DDE5DE] rounded-xl text-sm"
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
                className="w-full px-3.5 py-2.5 bg-white border border-[#DDE5DE] rounded-xl text-sm"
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
                className="w-full px-3.5 py-2.5 bg-white border border-[#DDE5DE] rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1.5">Pincode</label>
              <input
                type="text"
                required
                value={formData.pincode}
                onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                placeholder="571401"
                className="w-full px-3.5 py-2.5 bg-white border border-[#DDE5DE] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1.5">Area (Acres)</label>
              <input
                type="number"
                step="0.1"
                required
                value={formData.totalArea}
                onChange={(e) => setFormData({ ...formData, totalArea: parseFloat(e.target.value) || 0 })}
                className="w-full px-3.5 py-2.5 bg-white border border-[#DDE5DE] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1.5">Milk Price (₹/L)</label>
              <input
                type="number"
                step="0.5"
                min="1"
                required
                value={formData.milkPricePerLiter}
                onChange={(e) => setFormData({ ...formData, milkPricePerLiter: parseFloat(e.target.value) || 50 })}
                className="w-full px-3.5 py-2.5 bg-white border border-[#DDE5DE] rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-[#DDE5DE]">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-[#DDE5DE] text-[#647067] text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2.5 bg-[#15803D] hover:bg-[#166534] text-white font-bold rounded-xl text-xs"
            >
              {editingFarm ? 'Save Changes' : 'Create Farm'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Farm Assignments Modal */}
      <Modal
        isOpen={!!assignModalFarm}
        onClose={() => setAssignModalFarm(null)}
        title={`Manage Farm Access — ${assignModalFarm?.name || ''}`}
        subtitle="Assign a Farm Manager or Supervisor by their registered account email."
      >
        {assignModalFarm && (
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#17201A]">Current Assigned Managers / Supervisors</p>
              {!assignModalFarm.assignments || assignModalFarm.assignments.length === 0 ? (
                <p className="text-xs text-[#647067] bg-[#F6F8F5] p-3 rounded-xl border border-[#DDE5DE]">
                  No managers or supervisors assigned to this farm yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {assignModalFarm.assignments.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-[#F6F8F5] border border-[#DDE5DE] text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#17201A]">{a.user?.name}</p>
                        <p className="text-[11px] text-[#647067]">
                          {a.user?.email} • {a.role} • {a.canEditRecords ? 'Edit' : 'Read-Only'}
                        </p>
                      </div>
                      <button
                        onClick={() => handleRemoveAssignment(a.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={handleAssignSubmit} className="space-y-3 pt-3 border-t border-[#DDE5DE]">
              <p className="text-xs font-bold text-[#17201A]">Assign User</p>
              <input
                type="email"
                required
                value={assignForm.userEmail}
                onChange={(e) => setAssignForm({ ...assignForm, userEmail: e.target.value })}
                placeholder="manager@example.com"
                className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-sm"
              />
              <div className="grid grid-cols-2 gap-3 items-center">
                <select
                  value={assignForm.role}
                  onChange={(e) => setAssignForm({ ...assignForm, role: e.target.value })}
                  className="px-3 py-2 border border-[#DDE5DE] rounded-xl text-xs font-semibold"
                >
                  <option value="FARM_MANAGER">FARM MANAGER</option>
                  <option value="SUPERVISOR">SUPERVISOR</option>
                  <option value="MULTI_FARM_MANAGER">MULTI-FARM MANAGER</option>
                </select>
                <div className="flex flex-col gap-1 text-xs">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={assignForm.canEditRecords}
                      onChange={(e) => setAssignForm({ ...assignForm, canEditRecords: e.target.checked })}
                    />
                    Can edit records
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={assignForm.canManageStaff}
                      onChange={(e) => setAssignForm({ ...assignForm, canManageStaff: e.target.checked })}
                    />
                    Can manage staff
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAssignModalFarm(null)}
                  className="px-4 py-2 rounded-xl border border-[#DDE5DE] text-xs font-semibold"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#15803D] text-white font-bold rounded-xl text-xs"
                >
                  Assign User
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
};

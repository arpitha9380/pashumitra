import React, { useEffect, useState } from 'react';
import { adminService } from '../services/adminService';
import { farmService } from '../services/farmService';
import { Farm, FarmAssignment, Role } from '../types';
import { Modal } from '../components/Modal';
import { formatDate } from '../utils/formatters';
import { ShieldCheck, Users, Building2, Beef, Camera, Plus, Trash2 } from 'lucide-react';

const ROLES: Role[] = [
  'SUPER_ADMIN',
  'FARM_OWNER',
  'MULTI_FARM_MANAGER',
  'FARM_MANAGER',
  'SUPERVISOR',
  'FARMER',
  'ADMIN',
];

export const SuperAdmin: React.FC = () => {
  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<FarmAssignment[]>([]);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAssignOpen, setIsAssignOpen] = useState(false);

  const [assignForm, setAssignForm] = useState({
    userEmail: '',
    farmId: 0,
    role: 'FARM_MANAGER',
    canEditRecords: true,
    canManageStaff: true,
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ovRes, usersRes, assignRes, farmsRes] = await Promise.all([
        adminService.getOverview(),
        adminService.getUsers(),
        adminService.getAssignments(),
        farmService.getFarms(),
      ]);
      if (ovRes.success) setOverview(ovRes.data);
      if (usersRes.success) setUsers(usersRes.data);
      if (assignRes.success) setAssignments(assignRes.data);
      if (farmsRes.success && Array.isArray(farmsRes.data)) {
        setFarms(farmsRes.data);
        if (farmsRes.data.length > 0) {
          setAssignForm((prev) => ({ ...prev, farmId: prev.farmId || farmsRes.data[0].id }));
        }
      }
    } catch (err) {
      console.error('Error loading Super Admin console:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleRoleChange = async (userId: number, role: string) => {
    try {
      await adminService.updateUser(userId, { role });
      loadAll();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error updating role');
    }
  };

  const handleToggleActive = async (u: any) => {
    try {
      await adminService.updateUser(u.id, { isActive: !u.isActive });
      loadAll();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error updating account status');
    }
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminService.assignToFarm(assignForm);
      setIsAssignOpen(false);
      setAssignForm((prev) => ({ ...prev, userEmail: '' }));
      loadAll();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error assigning user to farm');
    }
  };

  const handleRemoveAssignment = async (id: number) => {
    if (window.confirm('Remove this farm assignment?')) {
      try {
        await adminService.removeAssignment(id);
        loadAll();
      } catch (err: any) {
        alert(err.response?.data?.message || 'Error removing assignment');
      }
    }
  };

  if (loading) {
    return <div className="py-16 text-center text-xs text-[#647067]">Loading Super Admin Control Center...</div>;
  }

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#17201A]">Super Admin Platform Control</h2>
          <p className="text-xs text-[#647067]">
            Manage user roles, account status, farm registrations, and farm-level manager/supervisor assignments
          </p>
        </div>
        <button
          onClick={() => setIsAssignOpen(true)}
          className="px-4 py-2.5 bg-[#15803D] hover:bg-[#166534] text-white font-bold rounded-xl text-xs flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Assign User to Farm</span>
        </button>
      </div>

      {/* Platform KPIs */}
      {overview && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="bg-white rounded-2xl p-4 border border-[#DDE5DE] shadow-xs">
            <div className="flex items-center justify-between text-[#647067] text-xs font-bold">
              <span>Platform Users</span>
              <ShieldCheck className="w-4 h-4 text-[#15803D]" />
            </div>
            <p className="text-2xl font-black text-[#17201A] mt-1">{overview.totalUsers}</p>
            <p className="text-[11px] text-[#647067]">{overview.activeUsers} active</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-[#DDE5DE] shadow-xs">
            <div className="flex items-center justify-between text-[#647067] text-xs font-bold">
              <span>Registered Farms</span>
              <Building2 className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-2xl font-black text-[#17201A] mt-1">{overview.totalFarms}</p>
            <p className="text-[11px] text-[#647067]">{overview.totalAssignments} assignments</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-[#DDE5DE] shadow-xs">
            <div className="flex items-center justify-between text-[#647067] text-xs font-bold">
              <span>Total Livestock</span>
              <Beef className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-black text-[#17201A] mt-1">{overview.totalAnimals}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-[#DDE5DE] shadow-xs">
            <div className="flex items-center justify-between text-[#647067] text-xs font-bold">
              <span>Farm Workforce</span>
              <Users className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-2xl font-black text-[#17201A] mt-1">{overview.totalWorkforce}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-[#DDE5DE] shadow-xs">
            <div className="flex items-center justify-between text-[#647067] text-xs font-bold">
              <span>Monitoring Photos</span>
              <Camera className="w-4 h-4 text-purple-600" />
            </div>
            <p className="text-2xl font-black text-[#17201A] mt-1">{overview.totalMonitoringPhotos}</p>
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-[#DDE5DE] shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-[#DDE5DE]">
          <h3 className="text-sm font-bold text-[#17201A]">User Accounts & Authority Levels</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#F6F8F5] border-b border-[#DDE5DE] text-[10px] font-bold uppercase text-[#647067]">
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Authority Role</th>
                <th className="py-3 px-4">Owned / Assigned Farms</th>
                <th className="py-3 px-4">Joined</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDE5DE]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4">
                    <p className="font-bold text-[#17201A]">{u.name}</p>
                    <p className="text-[11px] text-[#647067]">{u.email}</p>
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      className="px-2.5 py-1 bg-[#F6F8F5] border border-[#DDE5DE] rounded-lg text-xs font-bold text-[#17201A]"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 text-[#647067]">
                    {u._count?.farms || 0} owned • {u._count?.farmAssignments || 0} assigned
                  </td>
                  <td className="py-3 px-4 text-[#647067]">{formatDate(u.createdAt)}</td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => handleToggleActive(u)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                        u.isActive
                          ? 'bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7]'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {u.isActive ? 'ACTIVE' : 'DISABLED'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Farm Assignments Table */}
      <div className="bg-white rounded-2xl border border-[#DDE5DE] shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-[#DDE5DE] flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#17201A]">Farm Assignments</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#F6F8F5] border-b border-[#DDE5DE] text-[10px] font-bold uppercase text-[#647067]">
                <th className="py-3 px-4">Assigned User</th>
                <th className="py-3 px-4">Farm</th>
                <th className="py-3 px-4">Assignment Role</th>
                <th className="py-3 px-4">Permissions</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DDE5DE]">
              {assignments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#647067]">
                    No explicit farm assignments configured.
                  </td>
                </tr>
              ) : (
                assignments.map((a) => (
                  <tr key={a.id}>
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#17201A]">{a.user?.name}</p>
                      <p className="text-[11px] text-[#647067]">{a.user?.email}</p>
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#17201A]">{a.farm?.name}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-[#F0FDF4] text-[#15803D] text-[10px] font-bold">
                        {a.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#647067]">
                      {a.canEditRecords ? 'Edit Records' : 'Read-Only'} •{' '}
                      {a.canManageStaff ? 'Manage Staff' : 'No Staff Edit'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleRemoveAssignment(a.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Assignment Modal */}
      <Modal
        isOpen={isAssignOpen}
        onClose={() => setIsAssignOpen(false)}
        title="Assign Manager / Supervisor to Farm"
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#17201A] mb-1">User Email *</label>
            <input
              type="email"
              required
              value={assignForm.userEmail}
              onChange={(e) => setAssignForm({ ...assignForm, userEmail: e.target.value })}
              placeholder="manager@example.com"
              className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Farm *</label>
              <select
                value={assignForm.farmId}
                onChange={(e) => setAssignForm({ ...assignForm, farmId: parseInt(e.target.value, 10) })}
                className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-sm"
              >
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Role</label>
              <select
                value={assignForm.role}
                onChange={(e) => setAssignForm({ ...assignForm, role: e.target.value })}
                className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-sm"
              >
                <option value="FARM_MANAGER">FARM MANAGER</option>
                <option value="SUPERVISOR">SUPERVISOR</option>
                <option value="MULTI_FARM_MANAGER">MULTI-FARM MANAGER</option>
              </select>
            </div>
          </div>
          <div className="flex gap-4 text-xs">
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={assignForm.canEditRecords}
                onChange={(e) => setAssignForm({ ...assignForm, canEditRecords: e.target.checked })}
              />
              Can Edit Farm Records
            </label>
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={assignForm.canManageStaff}
                onChange={(e) => setAssignForm({ ...assignForm, canManageStaff: e.target.checked })}
              />
              Can Manage Workforce
            </label>
          </div>
          <div className="pt-3 flex justify-end gap-2 border-t border-[#DDE5DE]">
            <button
              type="button"
              onClick={() => setIsAssignOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#DDE5DE] text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#15803D] text-white font-bold rounded-xl text-xs"
            >
              Save Assignment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

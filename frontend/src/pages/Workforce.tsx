import React, { useEffect, useState } from 'react';
import { workforceService } from '../services/workforceService';
import { farmService } from '../services/farmService';
import { Farm, WorkforceMember, WorkforcePosition, WorkforceStatus, WorkforceSummary } from '../types';
import { Modal } from '../components/Modal';
import { EmptyState } from '../components/EmptyState';
import { SkeletonTable } from '../components/Skeletons';
import { formatDate } from '../utils/formatters';
import { Users, Plus, Edit3, Trash2, Search, Phone, Building2, CheckCircle2, Clock } from 'lucide-react';

const POSITIONS: WorkforcePosition[] = [
  'MILKING',
  'ANIMAL_CARE',
  'FEEDING',
  'HYGIENE',
  'VET_ASSISTANT',
  'MAINTENANCE',
  'SUPERVISOR_STAFF',
  'OTHER',
];

export const Workforce: React.FC = () => {
  const [members, setMembers] = useState<WorkforceMember[]>([]);
  const [summary, setSummary] = useState<WorkforceSummary | null>(null);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<WorkforceMember | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Filters
  const [farmFilter, setFarmFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [positionFilter, setPositionFilter] = useState('');
  const [search, setSearch] = useState('');

  const [formData, setFormData] = useState({
    farmId: 0,
    staffCode: '',
    name: '',
    phone: '',
    email: '',
    position: 'MILKING' as WorkforcePosition,
    responsibilities: '',
    joiningDate: new Date().toISOString().split('T')[0],
    status: 'ACTIVE' as WorkforceStatus,
    notes: '',
  });

  const fetchFarms = async () => {
    try {
      const res = await farmService.getFarms();
      if (res.success && Array.isArray(res.data)) {
        setFarms(res.data);
        if (res.data.length > 0) {
          setFormData((prev) => ({ ...prev, farmId: prev.farmId || res.data[0].id }));
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchWorkforce = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await workforceService.getWorkforce({
        farmId: farmFilter || undefined,
        status: statusFilter || undefined,
        position: positionFilter || undefined,
        search: search || undefined,
      });
      if (res.success) {
        setMembers(res.data || []);
        setSummary(res.summary || null);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to load workforce records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFarms();
  }, []);

  useEffect(() => {
    fetchWorkforce();
  }, [farmFilter, statusFilter, positionFilter, search]);

  const handleOpenAdd = () => {
    if (farms.length === 0) {
      alert('Please register or be assigned to a farm first before adding workforce staff.');
      return;
    }
    setEditingMember(null);
    setFormData({
      farmId: farmFilter ? parseInt(farmFilter, 10) : farms[0].id,
      staffCode: `STF-${Math.floor(100 + Math.random() * 900)}`,
      name: '',
      phone: '',
      email: '',
      position: 'MILKING',
      responsibilities: '',
      joiningDate: new Date().toISOString().split('T')[0],
      status: 'ACTIVE',
      notes: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (m: WorkforceMember) => {
    setEditingMember(m);
    setFormData({
      farmId: m.farmId,
      staffCode: m.staffCode,
      name: m.name,
      phone: m.phone,
      email: m.email || '',
      position: m.position,
      responsibilities: m.responsibilities,
      joiningDate: m.joiningDate.split('T')[0],
      status: m.status,
      notes: m.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingMember) {
        await workforceService.updateMember(editingMember.id, formData);
      } else {
        await workforceService.createMember(formData);
      }
      setIsModalOpen(false);
      fetchWorkforce();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error saving staff record');
    }
  };

  const handleToggleStatus = async (m: WorkforceMember) => {
    const nextStatus: WorkforceStatus = m.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await workforceService.updateStatus(m.id, nextStatus);
      fetchWorkforce();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error updating status');
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Remove this staff member record from the farm?')) {
      try {
        await workforceService.deleteMember(id);
        fetchWorkforce();
      } catch (err: any) {
        alert(err.response?.data?.message || 'Error deleting staff record');
      }
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#17201A]">Workforce Management</h2>
          <p className="text-xs text-[#647067]">
            Manage farm staff records, positions, responsibilities, and active headcount (farm records, not login roles)
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-[#15803D] hover:bg-[#166534] text-white font-bold rounded-xl text-xs shadow-xs transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Register Staff Member</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#DDE5DE] shadow-xs flex items-center gap-4">
          <div className="p-3 bg-[#F0FDF4] text-[#15803D] rounded-xl border border-[#DCFCE7]">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase text-[#647067]">Total Registered Staff</p>
            <p className="text-2xl font-black text-[#17201A]">{summary?.totalWorkers ?? members.length}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#DDE5DE] shadow-xs flex items-center gap-4">
          <div className="p-3 bg-emerald-100 text-emerald-700 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase text-[#647067]">Active Staff</p>
            <p className="text-2xl font-black text-[#15803D]">{summary?.activeWorkers ?? 0}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#DDE5DE] shadow-xs flex items-center gap-4">
          <div className="p-3 bg-amber-100 text-amber-700 rounded-xl">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase text-[#647067]">Inactive / On Leave</p>
            <p className="text-2xl font-black text-amber-700">
              {(summary?.inactiveWorkers ?? 0) + (summary?.onLeaveWorkers ?? 0)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#DDE5DE] shadow-xs flex items-center gap-4">
          <div className="p-3 bg-blue-100 text-blue-700 rounded-xl">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase text-[#647067]">Farms Covered</p>
            <p className="text-2xl font-black text-[#17201A]">{summary?.perFarmCounts.length ?? farms.length}</p>
          </div>
        </div>
      </div>

      {/* Farm-wise Worker Counts Strip */}
      {summary && summary.perFarmCounts.length > 0 && (
        <div className="bg-white rounded-2xl p-4 border border-[#DDE5DE] shadow-xs">
          <p className="text-xs font-bold text-[#647067] uppercase mb-3">Farm-wise Workforce Distribution</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {summary.perFarmCounts.map((fc) => (
              <div key={fc.farmId} className="p-3 rounded-xl bg-[#F6F8F5] border border-[#DDE5DE]">
                <p className="text-xs font-bold text-[#17201A] truncate">{fc.farmName}</p>
                <p className="text-xs text-[#647067] mt-1">
                  <strong className="text-[#15803D]">{fc.active}</strong> active / {fc.total} total
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-[#DDE5DE] shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, staff ID, phone..."
            className="w-full pl-9 pr-3 py-2 bg-[#F6F8F5] border border-[#DDE5DE] rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
          />
        </div>

        <select
          value={farmFilter}
          onChange={(e) => setFarmFilter(e.target.value)}
          className="px-3 py-2 bg-[#F6F8F5] border border-[#DDE5DE] rounded-xl text-xs font-semibold text-[#17201A]"
        >
          <option value="">All Authorized Farms</option>
          {farms.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-[#F6F8F5] border border-[#DDE5DE] rounded-xl text-xs font-semibold text-[#17201A]"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="ON_LEAVE">ON LEAVE</option>
          <option value="INACTIVE">INACTIVE</option>
        </select>

        <select
          value={positionFilter}
          onChange={(e) => setPositionFilter(e.target.value)}
          className="px-3 py-2 bg-[#F6F8F5] border border-[#DDE5DE] rounded-xl text-xs font-semibold text-[#17201A]"
        >
          <option value="">All Positions</option>
          {POSITIONS.map((pos) => (
            <option key={pos} value={pos}>
              {pos.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <SkeletonTable />
      ) : members.length === 0 ? (
        <EmptyState
          title="No Workforce Records Found"
          description="Register farm workers, milkers, feeders, hygiene staff, and vet assistants to track farm responsibilities."
          actionLabel="Register Staff Member"
          onAction={handleOpenAdd}
          icon={<Users className="w-8 h-8" />}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-[#DDE5DE] shadow-xs overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F6F8F5] border-b border-[#DDE5DE] text-[11px] font-bold uppercase tracking-wider text-[#647067]">
                  <th className="py-3 px-4">Staff ID & Name</th>
                  <th className="py-3 px-4">Assigned Farm</th>
                  <th className="py-3 px-4">Position</th>
                  <th className="py-3 px-4">Responsibilities</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE5DE] text-xs">
                {members.map((m) => (
                  <tr key={m.id} className="hover:bg-[#F6F8F5]/80 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#17201A]">{m.name}</p>
                      <p className="text-[10px] font-semibold text-[#15803D]">{m.staffCode}</p>
                    </td>
                    <td className="py-3 px-4 font-medium text-[#17201A]">{m.farm?.name || 'N/A'}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-[10px] font-bold">
                        {m.position.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#647067] max-w-xs truncate" title={m.responsibilities}>
                      {m.responsibilities}
                    </td>
                    <td className="py-3 px-4 text-[#17201A]">
                      <div className="flex items-center gap-1">
                        <Phone className="w-3 h-3 text-[#647067]" />
                        <span>{m.phone}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#647067]">{formatDate(m.joiningDate)}</td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleToggleStatus(m)}
                        title="Click to toggle Active/Inactive"
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                          m.status === 'ACTIVE'
                            ? 'bg-[#F0FDF4] text-[#15803D] border border-[#DCFCE7]'
                            : m.status === 'ON_LEAVE'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {m.status}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1">
                      <button
                        onClick={() => handleOpenEdit(m)}
                        className="p-1.5 rounded-lg text-[#647067] hover:bg-slate-100"
                        title="Edit Staff"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(m.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                        title="Delete Staff"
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
        title={editingMember ? 'Edit Staff Member' : 'Register Workforce Member'}
        subtitle="Staff records are managed at the farm level without separate app logins."
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Assigned Farm *</label>
              <select
                value={formData.farmId}
                onChange={(e) => setFormData({ ...formData, farmId: parseInt(e.target.value, 10) })}
                className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-sm"
              >
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.district})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Unique Staff ID *</label>
              <input
                type="text"
                required
                value={formData.staffCode}
                onChange={(e) => setFormData({ ...formData, staffCode: e.target.value })}
                placeholder="STF-101"
                className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Basavaraj K."
                className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Contact Phone *</label>
              <input
                type="text"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+91 98801 11201"
                className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Position *</label>
              <select
                value={formData.position}
                onChange={(e) => setFormData({ ...formData, position: e.target.value as WorkforcePosition })}
                className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-sm"
              >
                {POSITIONS.map((p) => (
                  <option key={p} value={p}>
                    {p.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Joining Date *</label>
              <input
                type="date"
                required
                value={formData.joiningDate}
                onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
                className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#17201A] mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as WorkforceStatus })}
                className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-sm"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="ON_LEAVE">ON LEAVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#17201A] mb-1">Responsibilities *</label>
            <input
              type="text"
              required
              value={formData.responsibilities}
              onChange={(e) => setFormData({ ...formData, responsibilities: e.target.value })}
              placeholder="Morning & evening milking, udder hygiene, and parlor sanitization"
              className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#17201A] mb-1">Email (Optional)</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="staff@example.com"
              className="w-full px-3 py-2 border border-[#DDE5DE] rounded-xl text-sm"
            />
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-[#DDE5DE]">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#DDE5DE] text-[#647067] text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#15803D] hover:bg-[#166534] text-white font-bold rounded-xl text-xs"
            >
              {editingMember ? 'Save Changes' : 'Register Staff'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

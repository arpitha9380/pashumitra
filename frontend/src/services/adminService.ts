import api from './api';

export const adminService = {
  getOverview: async () => {
    const response = await api.get('/admin/overview');
    return response.data;
  },
  getUsers: async () => {
    const response = await api.get('/admin/users');
    return response.data;
  },
  updateUser: async (id: number, data: any) => {
    const response = await api.patch(`/admin/users/${id}`, data);
    return response.data;
  },
  getAssignments: async (farmId?: number) => {
    const response = await api.get('/admin/assignments', { params: farmId ? { farmId } : undefined });
    return response.data;
  },
  assignToFarm: async (data: {
    userId?: number;
    userEmail?: string;
    farmId: number;
    role: string;
    canEditRecords?: boolean;
    canManageStaff?: boolean;
  }) => {
    const response = await api.post('/admin/assignments', data);
    return response.data;
  },
  removeAssignment: async (id: number) => {
    const response = await api.delete(`/admin/assignments/${id}`);
    return response.data;
  },
};

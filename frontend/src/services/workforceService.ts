import api from './api';

export const workforceService = {
  getWorkforce: async (params?: Record<string, any>) => {
    const response = await api.get('/workforce', { params });
    return response.data;
  },
  createMember: async (data: any) => {
    const response = await api.post('/workforce', data);
    return response.data;
  },
  updateMember: async (id: number, data: any) => {
    const response = await api.put(`/workforce/${id}`, data);
    return response.data;
  },
  updateStatus: async (id: number, status: 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE') => {
    const response = await api.patch(`/workforce/${id}/status`, { status });
    return response.data;
  },
  deleteMember: async (id: number) => {
    const response = await api.delete(`/workforce/${id}`);
    return response.data;
  },
};

import api from './api';

export const salesService = {
  getSales: async (farmId?: number) => {
    const response = await api.get('/sales', { params: farmId ? { farmId } : undefined });
    return response.data;
  },
  createSale: async (data: any) => {
    const response = await api.post('/sales', data);
    return response.data;
  },
};

import api from './api';

export const salesService = {
  getSales: async () => {
    const response = await api.get('/sales');
    return response.data;
  },
  createSale: async (data: any) => {
    const response = await api.post('/sales', data);
    return response.data;
  },
};

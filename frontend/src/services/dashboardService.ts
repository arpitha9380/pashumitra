import api from './api';

export const dashboardService = {
  getSummary: async (farmId?: number) => {
    const response = await api.get('/dashboard/summary', { params: farmId ? { farmId } : undefined });
    return response.data;
  },
  getFarmComparison: async () => {
    const response = await api.get('/dashboard/farm-comparison');
    return response.data;
  },
  getMilkChart: async (farmId?: number) => {
    const response = await api.get('/dashboard/milk-production', { params: farmId ? { farmId } : undefined });
    return response.data;
  },
  getExpensesChart: async (farmId?: number) => {
    const response = await api.get('/dashboard/expenses', { params: farmId ? { farmId } : undefined });
    return response.data;
  },
  getFeedChart: async (farmId?: number) => {
    const response = await api.get('/dashboard/feed-consumption', { params: farmId ? { farmId } : undefined });
    return response.data;
  },
  getTopAnimalsChart: async (farmId?: number) => {
    const response = await api.get('/dashboard/top-animals', { params: farmId ? { farmId } : undefined });
    return response.data;
  },
  getBreedsChart: async (farmId?: number) => {
    const response = await api.get('/dashboard/breeds', { params: farmId ? { farmId } : undefined });
    return response.data;
  },
};

import api from './api';

export const dashboardService = {
  getSummary: async () => {
    const response = await api.get('/dashboard/summary');
    return response.data;
  },
  getMilkChart: async () => {
    const response = await api.get('/dashboard/milk-production');
    return response.data;
  },
  getExpensesChart: async () => {
    const response = await api.get('/dashboard/expenses');
    return response.data;
  },
  getFeedChart: async () => {
    const response = await api.get('/dashboard/feed-consumption');
    return response.data;
  },
  getTopAnimalsChart: async () => {
    const response = await api.get('/dashboard/top-animals');
    return response.data;
  },
  getBreedsChart: async () => {
    const response = await api.get('/dashboard/breeds');
    return response.data;
  },
};

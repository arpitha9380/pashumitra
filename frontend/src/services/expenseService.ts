import api from './api';

export const expenseService = {
  getExpenses: async (params?: Record<string, any>) => {
    const response = await api.get('/expenses', { params });
    return response.data;
  },
  createExpense: async (data: any) => {
    const response = await api.post('/expenses', data);
    return response.data;
  },
  updateExpense: async (id: number, data: any) => {
    const response = await api.put(`/expenses/${id}`, data);
    return response.data;
  },
  deleteExpense: async (id: number) => {
    const response = await api.delete(`/expenses/${id}`);
    return response.data;
  },
};

import api from './api';

export const reportService = {
  getReports: async (params: { range?: string; type?: string; startDate?: string; endDate?: string; farmId?: number }) => {
    const response = await api.get('/reports', { params });
    return response.data;
  },
};

import api from './api';

export const farmService = {
  getFarms: async () => {
    const response = await api.get('/farms');
    return response.data;
  },
  getFarmById: async (id: number) => {
    const response = await api.get(`/farms/${id}`);
    return response.data;
  },
  createFarm: async (data: any) => {
    const response = await api.post('/farms', data);
    return response.data;
  },
  updateFarm: async (id: number, data: any) => {
    const response = await api.put(`/farms/${id}`, data);
    return response.data;
  },
  deleteFarm: async (id: number) => {
    const response = await api.delete(`/farms/${id}`);
    return response.data;
  },
};

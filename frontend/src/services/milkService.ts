import api from './api';

export const milkService = {
  getAllMilk: async (params?: Record<string, any>) => {
    const response = await api.get('/milk', { params });
    return response.data;
  },
  getAnimalMilk: async (animalId: number) => {
    const response = await api.get(`/animals/${animalId}/milk`);
    return response.data;
  },
  createMilk: async (animalId: number, data: any) => {
    const response = await api.post(`/animals/${animalId}/milk`, data);
    return response.data;
  },
  updateMilk: async (id: number, data: any) => {
    const response = await api.put(`/milk/${id}`, data);
    return response.data;
  },
  deleteMilk: async (id: number) => {
    const response = await api.delete(`/milk/${id}`);
    return response.data;
  },
};

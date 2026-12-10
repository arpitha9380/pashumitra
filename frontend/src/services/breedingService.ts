import api from './api';

export const breedingService = {
  getAllBreeding: async (status?: string, farmId?: number) => {
    const response = await api.get('/breeding', { params: { status, ...(farmId ? { farmId } : {}) } });
    return response.data;
  },
  getAnimalBreeding: async (animalId: number) => {
    const response = await api.get(`/animals/${animalId}/breeding`);
    return response.data;
  },
  createBreeding: async (animalId: number, data: any) => {
    const response = await api.post(`/animals/${animalId}/breeding`, data);
    return response.data;
  },
  updateBreeding: async (id: number, data: any) => {
    const response = await api.put(`/breeding/${id}`, data);
    return response.data;
  },
  deleteBreeding: async (id: number) => {
    const response = await api.delete(`/breeding/${id}`);
    return response.data;
  },
};

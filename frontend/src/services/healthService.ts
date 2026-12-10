import api from './api';

export const healthService = {
  getAllHealthRecords: async (farmId?: number) => {
    const response = await api.get('/health', { params: farmId ? { farmId } : undefined });
    return response.data;
  },
  getAnimalHealthRecords: async (animalId: number) => {
    const response = await api.get(`/animals/${animalId}/health`);
    return response.data;
  },
  createHealthRecord: async (animalId: number, data: any) => {
    const response = await api.post(`/animals/${animalId}/health`, data);
    return response.data;
  },
  updateHealthRecord: async (id: number, data: any) => {
    const response = await api.put(`/health/${id}`, data);
    return response.data;
  },
  deleteHealthRecord: async (id: number) => {
    const response = await api.delete(`/health/${id}`);
    return response.data;
  },
};

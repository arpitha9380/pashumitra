import api from './api';

export const vaccinationService = {
  getAllVaccinations: async (filter?: 'upcoming' | 'overdue' | 'all', farmId?: number) => {
    const response = await api.get('/vaccinations', { params: { filter, ...(farmId ? { farmId } : {}) } });
    return response.data;
  },
  getAnimalVaccinations: async (animalId: number) => {
    const response = await api.get(`/animals/${animalId}/vaccinations`);
    return response.data;
  },
  createVaccination: async (animalId: number, data: any) => {
    const response = await api.post(`/animals/${animalId}/vaccinations`, data);
    return response.data;
  },
  updateVaccination: async (id: number, data: any) => {
    const response = await api.put(`/vaccinations/${id}`, data);
    return response.data;
  },
  deleteVaccination: async (id: number) => {
    const response = await api.delete(`/vaccinations/${id}`);
    return response.data;
  },
};

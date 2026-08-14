import api from './api';

export const animalService = {
  getAnimals: async (params?: Record<string, any>) => {
    const response = await api.get('/animals', { params });
    return response.data;
  },
  getAnimalById: async (id: number) => {
    const response = await api.get(`/animals/${id}`);
    return response.data;
  },
  createAnimal: async (data: any) => {
    const response = await api.post('/animals', data);
    return response.data;
  },
  updateAnimal: async (id: number, data: any) => {
    const response = await api.put(`/animals/${id}`, data);
    return response.data;
  },
  deleteAnimal: async (id: number) => {
    const response = await api.delete(`/animals/${id}`);
    return response.data;
  },
};

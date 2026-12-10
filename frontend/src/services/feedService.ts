import api from './api';

export const feedService = {
  getAllFeed: async (params?: Record<string, any>) => {
    const response = await api.get('/feed', { params });
    return response.data;
  },
  getAnimalFeed: async (animalId: number) => {
    const response = await api.get(`/animals/${animalId}/feed`);
    return response.data;
  },
  createFeed: async (animalId: number, data: any) => {
    const response = await api.post(`/animals/${animalId}/feed`, data);
    return response.data;
  },
  updateFeed: async (id: number, data: any) => {
    const response = await api.put(`/feed/${id}`, data);
    return response.data;
  },
  deleteFeed: async (id: number) => {
    const response = await api.delete(`/feed/${id}`);
    return response.data;
  },
};

import api from './api';

export const monitoringService = {
  getPhotos: async (params?: Record<string, any>) => {
    const response = await api.get('/monitoring', { params });
    return response.data;
  },
  uploadPhoto: async (data: any) => {
    const response = await api.post('/monitoring', data);
    return response.data;
  },
  deletePhoto: async (id: number) => {
    const response = await api.delete(`/monitoring/${id}`);
    return response.data;
  },
};

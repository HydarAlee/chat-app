import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, Message } from '../types';

// Extract to env or config
const API_URL = 'http://192.168.0.5:5100';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add token
api.interceptors.request.use(
  async config => {
    const token = await AsyncStorage.getItem('token');
    if (token) {
      // Use set method if available (Axios 1.x), otherwise fallback
      if (typeof config.headers.set === 'function') {
        config.headers.set('Authorization', `Baerer ${token}`);
      } else {
        // @ts-ignore - for older types or fallback
        config.headers.Authorization = token;
      }
    }
    return config;
  },
  error => {
    return Promise.reject(error);
  },
);

export const authApi = {
  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data; // Expected { token, user }
  },

  logout: async () => {
    const response = await api.get('/auth/logout');
    return response.data;
  },
};

export const userApi = {
  getAllUsers: async () => {
    const response = await api.get<User[]>('/users');
    return response.data;
  },
};

export const messageApi = {
  getMessages: async (otherUserId: number) => {
    const response = await api.get<Message[]>(`/messages/${otherUserId}`);
    return response.data;
  },

  markRead: async (fromUserId: number) => {
    const response = await api.put(`/messages/read/${fromUserId}`);
    return response.data;
  },
};

export default api;

import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  register: (email: string, password: string, role: string = 'user') =>
    api.post('/api/auth/register', { email, password, role }),
  login: (email: string, password: string) =>
    api.post('/api/auth/login', { email, password }),
};

export const usersAPI = {
  getProfile: () => api.get('/api/users/profile'),
  updateProfile: (data: any) => api.patch('/api/users/profile', data),
};

export const analyzeAPI = {
  analyzeText: (text: string, useLLM: boolean = false) =>
    api.post('/api/analyze/text', { text, use_llm: useLLM }),
};

export default api;
import { create } from 'zustand';
import api from '../lib/api.js';
import { User } from '../types/index.js';

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  loadUser: () => Promise<User | null>;
  logout: () => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: typeof window !== 'undefined' ? localStorage.getItem('taskflow_token') : null,
  loading: false,
  error: null,

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post('/auth/login', { email, password });
      const { token, user } = response.data;
      
      localStorage.setItem('taskflow_token', token);
      set({ user, token, loading: false });
      return user;
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'Login failed. Please check credentials.';
      set({ error: errMsg, loading: false });
      throw new Error(errMsg);
    }
  },

  register: async (name, email, password) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post('/auth/register', { name, email, password });
      const { token, user } = response.data;

      localStorage.setItem('taskflow_token', token);
      set({ user, token, loading: false });
      return user;
    } catch (err: any) {
      const errMsg = err.response?.data?.message || 'Registration failed. Check details.';
      set({ error: errMsg, loading: false });
      throw new Error(errMsg);
    }
  },

  loadUser: async () => {
    const token = get().token;
    if (!token) return null;

    set({ loading: true, error: null });
    try {
      const response = await api.get('/auth/me');
      const user = response.data;
      set({ user, loading: false });
      return user;
    } catch (err) {
      // Token might be expired or invalid
      localStorage.removeItem('taskflow_token');
      set({ user: null, token: null, loading: false });
      return null;
    }
  },

  logout: () => {
    localStorage.removeItem('taskflow_token');
    set({ user: null, token: null, error: null });
  },

  clearError: () => set({ error: null }),
}));

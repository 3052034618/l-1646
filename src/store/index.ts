import { create } from 'zustand';
import { User, UserRole, TaskStatus, SimulationTask } from '../../shared/types';
import { authApi, taskApi } from '../api/endpoints';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  verify: () => Promise<void>;
  setUser: (user: User) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: localStorage.getItem('token'),
  isAuthenticated: !!localStorage.getItem('token'),
  isLoading: false,

  login: async (username: string, password: string) => {
    set({ isLoading: true });
    try {
      const result = await authApi.login(username, password);
      localStorage.setItem('token', result.token);
      localStorage.setItem('user', JSON.stringify(result.user));
      set({
        user: result.user,
        token: result.token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({
      user: null,
      token: null,
      isAuthenticated: false,
    });
  },

  verify: async () => {
    set({ isLoading: true });
    try {
      const result = await authApi.verify();
      set({
        user: result.user,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  },

  setUser: (user: User) => set({ user }),
}));

interface TaskState {
  tasks: SimulationTask[];
  total: number;
  currentTask: SimulationTask | null;
  isLoading: boolean;

  fetchTasks: (params?: any) => Promise<void>;
  fetchTask: (id: string) => Promise<void>;
  createTask: (data: any) => Promise<string>;
  setCurrentTask: (task: SimulationTask | null) => void;
}

export const useTaskStore = create<TaskState>((set, get) => ({
  tasks: [],
  total: 0,
  currentTask: null,
  isLoading: false,

  fetchTasks: async (params) => {
    set({ isLoading: true });
    try {
      const result = await taskApi.list(params);
      set({
        tasks: result.items,
        total: result.total,
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  fetchTask: async (id: string) => {
    set({ isLoading: true });
    try {
      const task = await taskApi.get(id);
      set({
        currentTask: task,
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  createTask: async (data) => {
    const result = await taskApi.create(data);
    return result.taskId;
  },

  setCurrentTask: (task) => set({ currentTask: task }),
}));

import { create } from 'zustand';
import api from '../lib/api.js';
import { Project, Task, User, TaskStatus, TaskPriority, ProjectStatus } from '../types/index.js';

interface ProjectState {
  projects: Project[];
  activeProject: Project | null;
  tasks: Task[];
  users: User[]; // All workspace users (Admin only)
  loading: boolean;
  tasksLoading: boolean;
  error: string | null;

  // Projects Actions
  fetchProjects: () => Promise<Project[]>;
  fetchProjectById: (id: string) => Promise<Project>;
  createProject: (data: { title: string; description: string; members: string[]; dueDate: string }) => Promise<Project>;
  updateProject: (id: string, data: { title?: string; description?: string; members?: string[]; status?: ProjectStatus; dueDate?: string }) => Promise<Project>;
  deleteProject: (id: string) => Promise<void>;

  // Tasks Actions
  fetchTasks: (projectId?: string) => Promise<Task[]>;
  createTask: (data: { title: string; description: string; assignedTo: string; projectId: string; priority: TaskPriority; dueDate: string }) => Promise<Task>;
  updateTask: (id: string, data: { title?: string; description?: string; assignedTo?: string; priority?: TaskPriority; status?: TaskStatus; dueDate?: string }) => Promise<Task>;
  deleteTask: (id: string) => Promise<void>;

  // Comments Actions
  addComment: (taskId: string, text: string) => Promise<Task>;
  deleteComment: (taskId: string, commentId: string) => Promise<Task>;

  // Team Management (Admin only)
  fetchUsers: () => Promise<User[]>;
  updateUserRole: (userId: string, role: 'admin' | 'member') => Promise<User>;
  deleteUser: (userId: string) => Promise<void>;

  // Real-time Socket Event Handlers
  onTaskCreated: (task: Task) => void;
  onTaskUpdated: (task: Task) => void;
  onTaskDeleted: (data: { taskId: string }) => void;
  onProjectUpdated: (project: Project) => void;
  onProjectDeleted: (data: { projectId: string }) => void;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  activeProject: null,
  tasks: [],
  users: [],
  loading: false,
  tasksLoading: false,
  error: null,

  // PROJECTS ACTIONS
  fetchProjects: async () => {
    set({ loading: true, error: null });
    try {
      const response = await api.get('/projects');
      set({ projects: response.data, loading: false });
      return response.data;
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to fetch projects.';
      set({ error: msg, loading: false });
      return [];
    }
  },

  fetchProjectById: async (id) => {
    set({ loading: true, error: null });
    try {
      const response = await api.get(`/projects/${id}`);
      set({ activeProject: response.data, loading: false });
      return response.data;
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to fetch project details.';
      set({ error: msg, loading: false });
      throw new Error(msg);
    }
  },

  createProject: async (data) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post('/projects', data);
      const newProj = response.data;
      set((state) => ({
        projects: [newProj, ...state.projects],
        loading: false,
      }));
      return newProj;
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to create project.';
      set({ error: msg, loading: false });
      throw new Error(msg);
    }
  },

  updateProject: async (id, data) => {
    set({ loading: true, error: null });
    try {
      const response = await api.put(`/projects/${id}`, data);
      const updatedProj = response.data;
      set((state) => ({
        projects: state.projects.map((p) => (p._id === id ? updatedProj : p)),
        activeProject: state.activeProject?._id === id ? updatedProj : state.activeProject,
        loading: false,
      }));
      return updatedProj;
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to update project.';
      set({ error: msg, loading: false });
      throw new Error(msg);
    }
  },

  deleteProject: async (id) => {
    set({ loading: true, error: null });
    try {
      await api.delete(`/projects/${id}`);
      set((state) => ({
        projects: state.projects.filter((p) => p._id !== id),
        activeProject: state.activeProject?._id === id ? null : state.activeProject,
        tasks: state.tasks.filter((t) => {
          const tProjId = typeof t.projectId === 'string' ? t.projectId : t.projectId._id;
          return tProjId !== id;
        }),
        loading: false,
      }));
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to delete project.';
      set({ error: msg, loading: false });
      throw new Error(msg);
    }
  },

  // TASKS ACTIONS
  fetchTasks: async (projectId) => {
    set({ tasksLoading: true, error: null });
    try {
      const url = projectId ? `/tasks?projectId=${projectId}` : '/tasks';
      const response = await api.get(url);
      set({ tasks: response.data, tasksLoading: false });
      return response.data;
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to fetch tasks.';
      set({ error: msg, tasksLoading: false });
      return [];
    }
  },

  createTask: async (data) => {
    set({ tasksLoading: true, error: null });
    try {
      const response = await api.post('/tasks', data);
      const newTask = response.data;
      set((state) => ({
        tasks: [newTask, ...state.tasks],
        tasksLoading: false,
      }));
      return newTask;
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to create task.';
      set({ error: msg, tasksLoading: false });
      throw new Error(msg);
    }
  },

  updateTask: async (id, data) => {
    try {
      const response = await api.put(`/tasks/${id}`, data);
      const updatedTask = response.data;
      set((state) => ({
        tasks: state.tasks.map((t) => (t._id === id ? updatedTask : t)),
      }));
      return updatedTask;
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to update task.';
      set({ error: msg });
      throw new Error(msg);
    }
  },

  deleteTask: async (id) => {
    try {
      await api.delete(`/tasks/${id}`);
      set((state) => ({
        tasks: state.tasks.filter((t) => t._id !== id),
      }));
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to delete task.';
      set({ error: msg });
      throw new Error(msg);
    }
  },

  // COMMENTS ACTIONS
  addComment: async (taskId, text) => {
    try {
      const response = await api.post(`/tasks/${taskId}/comments`, { text });
      const updatedTask = response.data;
      set((state) => ({
        tasks: state.tasks.map((t) => (t._id === taskId ? updatedTask : t)),
      }));
      return updatedTask;
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to add comment.';
      set({ error: msg });
      throw new Error(msg);
    }
  },

  deleteComment: async (taskId, commentId) => {
    try {
      const response = await api.delete(`/tasks/${taskId}/comments/${commentId}`);
      const updatedTask = response.data;
      set((state) => ({
        tasks: state.tasks.map((t) => (t._id === taskId ? updatedTask : t)),
      }));
      return updatedTask;
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to delete comment.';
      set({ error: msg });
      throw new Error(msg);
    }
  },

  // TEAM MANAGEMENT (Admin only)
  fetchUsers: async () => {
    set({ loading: true, error: null });
    try {
      const response = await api.get('/users');
      set({ users: response.data, loading: false });
      return response.data;
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to fetch users.';
      set({ error: msg, loading: false });
      return [];
    }
  },

  updateUserRole: async (userId, role) => {
    set({ loading: true, error: null });
    try {
      const response = await api.put('/users/role', { userId, role });
      const updatedUser = response.data;
      set((state) => ({
        users: state.users.map((u) => (u.id === userId || u._id === userId ? updatedUser : u)),
        loading: false,
      }));
      return updatedUser;
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to update user role.';
      set({ error: msg, loading: false });
      throw new Error(msg);
    }
  },

  deleteUser: async (userId) => {
    set({ loading: true, error: null });
    try {
      await api.delete(`/users/${userId}`);
      set((state) => ({
        users: state.users.filter((u) => u.id !== userId && u._id !== userId),
        loading: false,
      }));
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to delete user.';
      set({ error: msg, loading: false });
      throw new Error(msg);
    }
  },

  // SOCKET HANDLERS
  onTaskCreated: (task) => {
    set((state) => {
      if (state.tasks.some((t) => t._id === task._id)) return {};
      return { tasks: [task, ...state.tasks] };
    });
  },

  onTaskUpdated: (task) => {
    set((state) => ({
      tasks: state.tasks.map((t) => (t._id === task._id ? task : t)),
    }));
  },

  onTaskDeleted: ({ taskId }) => {
    set((state) => ({
      tasks: state.tasks.filter((t) => t._id !== taskId),
    }));
  },

  onProjectUpdated: (project) => {
    set((state) => ({
      projects: state.projects.map((p) => (p._id === project._id ? project : p)),
      activeProject: state.activeProject?._id === project._id ? project : state.activeProject,
    }));
  },

  onProjectDeleted: ({ projectId }) => {
    set((state) => ({
      projects: state.projects.filter((p) => p._id !== projectId),
      activeProject: state.activeProject?._id === projectId ? null : state.activeProject,
      tasks: state.tasks.filter((t) => {
        const tProjId = typeof t.projectId === 'string' ? t.projectId : t.projectId._id;
        return tProjId !== projectId;
      }),
    }));
  },
}));

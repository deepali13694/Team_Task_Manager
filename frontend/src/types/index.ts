export type UserRole = 'admin' | 'member';

export interface User {
  id: string;
  _id?: string; // fallback for mongoose responses
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  createdAt?: string;
}

export type ProjectStatus = 'active' | 'completed' | 'on_hold';

export interface Project {
  _id: string;
  title: string;
  description: string;
  createdBy: User;
  members: User[];
  status: ProjectStatus;
  dueDate: string;
  createdAt: string;
}

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in_progress' | 'completed';

export interface Comment {
  _id: string;
  user: User | string;
  userName: string;
  text: string;
  createdAt: string;
}

export interface ActivityLog {
  _id: string;
  user: User | string;
  userName: string;
  action: string;
  createdAt: string;
}

export interface Task {
  _id: string;
  title: string;
  description: string;
  assignedTo: User;
  projectId: { _id: string; title: string } | string;
  priority: TaskPriority;
  status: TaskStatus;
  comments: Comment[];
  attachments?: string[];
  activityLogs: ActivityLog[];
  dueDate: string;
  createdAt: string;
}

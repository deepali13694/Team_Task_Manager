import { useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { useProjectStore } from '../store/projectStore.js';
import { Task, Project } from '../types/index.js';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

let socket: Socket | null = null;

export const getSocket = (): Socket => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: true,
    });
  }
  return socket;
};

export const useSocket = (projectId?: string) => {
  const {
    onTaskCreated,
    onTaskUpdated,
    onTaskDeleted,
    onProjectUpdated,
    onProjectDeleted,
  } = useProjectStore();

  useEffect(() => {
    if (!projectId) return;

    const s = getSocket();

    // Connect and join project room
    if (!s.connected) {
      s.connect();
    }

    s.emit('join_project', projectId);
    // console.log(`[Socket.io]: Subscribed to updates for project: ${projectId}`);

    // Set up event listeners
    s.on('task_created', (task: Task) => {
      onTaskCreated(task);
    });

    s.on('task_updated', (task: Task) => {
      onTaskUpdated(task);
    });

    s.on('task_deleted', (data: { taskId: string }) => {
      onTaskDeleted(data);
    });

    s.on('project_updated', (project: Project) => {
      onProjectUpdated(project);
    });

    s.on('project_deleted', (data: { projectId: string }) => {
      onProjectDeleted(data);
    });

    // Clean up subscriptions
    return () => {
      s.emit('leave_project', projectId);
      s.off('task_created');
      s.off('task_updated');
      s.off('task_deleted');
      s.off('project_updated');
      s.off('project_deleted');
      // console.log(`[Socket.io]: Unsubscribed from project: ${projectId}`);
    };
  }, [projectId, onTaskCreated, onTaskUpdated, onTaskDeleted, onProjectUpdated, onProjectDeleted]);

  return getSocket();
};

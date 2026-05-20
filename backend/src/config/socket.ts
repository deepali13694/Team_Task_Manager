import { Server as HttpServer } from 'http';
import { Server as SocketServer } from 'socket.io';

let io: SocketServer | null = null;

export const initSocket = (server: HttpServer) => {
  io = new SocketServer(server, {
    cors: {
      origin: '*', // Open in development, customizable for security
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
    },
  });

  io.on('connection', (socket) => {
    // Join room for specific project updates
    socket.on('join_project', (projectId: string) => {
      socket.join(`project_${projectId}`);
      // console.log(`[Socket.io]: Client ${socket.id} joined room: project_${projectId}`);
    });

    socket.on('leave_project', (projectId: string) => {
      socket.leave(`project_${projectId}`);
      // console.log(`[Socket.io]: Client ${socket.id} left room: project_${projectId}`);
    });

    socket.on('disconnect', () => {
      // console.log(`[Socket.io]: Client disconnected: ${socket.id}`);
    });
  });

  return io;
};

export const getIO = (): SocketServer => {
  if (!io) {
    throw new Error('Socket.io has not been initialized!');
  }
  return io;
};

export const emitToProject = (projectId: string, event: string, data: any) => {
  if (io) {
    io.to(`project_${projectId}`).emit(event, data);
  }
};

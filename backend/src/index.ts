import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { initSocket } from './config/socket.js';
import authRoutes from './routes/auth.js';
import projectRoutes from './routes/projects.js';
import taskRoutes from './routes/tasks.js';
import userRoutes from './routes/users.js';
import { errorHandler } from './middleware/errorHandler.js';

// Load environment variables
dotenv.config();

const app = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(
  cors({
    origin: '*', // Customize this for production
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body parser
app.use(express.json());

// Initialize Socket.io
initSocket(httpServer);

// Default health check route
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'TaskFlow API is running smoothly' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/users', userRoutes);

// Centralized error handler
app.use(errorHandler);

// Database Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/taskflow';

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log('[Database]: Connected to MongoDB successfully.');
    
    // Start listening
    httpServer.listen(PORT, () => {
      console.log(`[Server]: TaskFlow API Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('[Database]: MongoDB connection error:', err);
    process.exit(1);
  });

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/taskflow';

const seedDatabase = async () => {
  try {
    console.log('[Seeder]: Connecting to database...');
    await mongoose.connect(MONGODB_URI);
    console.log('[Seeder]: Connected successfully. Purging collections...');

    // Clear existing data
    await User.deleteMany({});
    await Project.deleteMany({});
    await Task.deleteMany({});

    console.log('[Seeder]: Collections cleared. Seeding users...');

    // Create users
    const admin = new User({
      name: 'Alice Admin',
      email: 'admin@taskflow.com',
      password: 'admin123',
      role: 'admin',
      avatar: 'https://api.dicebear.com/7.x/initials/svg?seed=Alice%20Admin&backgroundColor=6366f1',
    });

    const memberBob = new User({
      name: 'Bob Member',
      email: 'bob@taskflow.com',
      password: 'member123',
      role: 'member',
      avatar: 'https://api.dicebear.com/7.x/initials/svg?seed=Bob%20Member&backgroundColor=3b82f6',
    });

    const memberCharlie = new User({
      name: 'Charlie Member',
      email: 'charlie@taskflow.com',
      password: 'member123',
      role: 'member',
      avatar: 'https://api.dicebear.com/7.x/initials/svg?seed=Charlie%20Member&backgroundColor=10b981',
    });

    await admin.save();
    await memberBob.save();
    await memberCharlie.save();

    console.log('[Seeder]: Users seeded successfully.');
    console.log('[Seeder]: Seeding projects...');

    // Create a project
    const project = new Project({
      title: 'TaskFlow Release v1.0',
      description: 'The roadmap and execution board for the core TaskFlow release, including full-stack capabilities, dashboards, real-time collaboration, and mobile responsiveness.',
      createdBy: admin._id,
      members: [memberBob._id, memberCharlie._id],
      status: 'active',
      dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days from now
    });

    await project.save();

    console.log('[Seeder]: Project seeded successfully.');
    console.log('[Seeder]: Seeding tasks...');

    // Create tasks
    const task1 = new Task({
      title: 'Design high-fidelity dashboard mockups',
      description: 'Craft modern dark-mode responsive mockup templates featuring analytics grids, productivity area charts, and team feed cards.',
      assignedTo: memberBob._id,
      projectId: project._id,
      priority: 'high',
      status: 'completed',
      dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago (completed)
      comments: [
        {
          user: admin._id as any,
          userName: admin.name,
          text: 'These mockups look amazing! Love the neon gradient cards.',
          createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        },
      ],
      activityLogs: [
        {
          user: admin._id as any,
          userName: admin.name,
          action: 'created this task',
          createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        },
        {
          user: memberBob._id as any,
          userName: memberBob.name,
          action: 'changed status from "todo" to "in_progress"',
          createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        },
        {
          user: memberBob._id as any,
          userName: memberBob.name,
          action: 'changed status from "in_progress" to "completed"',
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        },
      ],
    });

    const task2 = new Task({
      title: 'Build Express JWT authentication system',
      description: 'Implement secure routes, password hashing hooks with bcryptjs, and auth guards to secure endpoints against unauthorized access.',
      assignedTo: memberCharlie._id,
      projectId: project._id,
      priority: 'medium',
      status: 'in_progress',
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
      comments: [],
      activityLogs: [
        {
          user: admin._id as any,
          userName: admin.name,
          action: 'created this task',
          createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
        },
        {
          user: memberCharlie._id as any,
          userName: memberCharlie.name,
          action: 'changed status from "todo" to "in_progress"',
          createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        },
      ],
    });

    const task3 = new Task({
      title: 'Add real-time updates via Socket.io',
      description: 'Set up room subscription handlers based on projectId to dynamically update Kanban boards when teammates move cards.',
      assignedTo: memberBob._id,
      projectId: project._id,
      priority: 'high',
      status: 'todo',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      comments: [],
      activityLogs: [
        {
          user: admin._id as any,
          userName: admin.name,
          action: 'created this task',
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        },
      ],
    });

    const task4 = new Task({
      title: 'Integrate Recharts visual graphs',
      description: 'Wire up completed tasks and team workload distributions with glowing dynamic charts on the admin analytics page.',
      assignedTo: memberCharlie._id,
      projectId: project._id,
      priority: 'low',
      status: 'todo',
      dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), // 10 days from now
      comments: [],
      activityLogs: [
        {
          user: admin._id as any,
          userName: admin.name,
          action: 'created this task',
          createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        },
      ],
    });

    await task1.save();
    await task2.save();
    await task3.save();
    await task4.save();

    console.log('[Seeder]: Tasks seeded successfully.');
    console.log('[Seeder]: Seeding process completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('[Seeder]: Seed failed with error:', err);
    process.exit(1);
  }
};

seedDatabase();

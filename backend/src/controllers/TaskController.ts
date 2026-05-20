import { Response, NextFunction } from 'express';
import Task from '../models/Task.js';
import Project from '../models/Project.js';
import User from '../models/User.js';
import { AuthRequest } from '../middleware/auth.js';
import { emitToProject } from '../config/socket.js';

export const getTasks = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { projectId } = req.query;
    
    let query: any = {};
    if (projectId) {
      query.projectId = projectId;
    } else {
      // If no project specified, let's find all projects the user is involved in
      let projectQuery: any = {};
      if (req.user!.role !== 'admin') {
        projectQuery = {
          $or: [
            { createdBy: req.user!.id },
            { members: req.user!.id }
          ]
        };
      }
      const myProjects = await Project.find(projectQuery).select('_id');
      const projectIds = myProjects.map(p => p._id);
      query.projectId = { $in: projectIds };
    }

    const tasks = await Task.find(query)
      .populate('assignedTo', 'name email role avatar')
      .populate('projectId', 'title')
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (err) {
    next(err);
  }
};

export const createTask = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { title, description, assignedTo, projectId, priority, dueDate } = req.body;

    const project = await Project.findById(projectId);
    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    const creator = await User.findById(req.user!.id);
    const creatorName = creator ? creator.name : 'Admin';

    const task = new Task({
      title,
      description,
      assignedTo,
      projectId,
      priority,
      status: 'todo',
      dueDate,
      comments: [],
      activityLogs: [
        {
          user: req.user!.id,
          userName: creatorName,
          action: 'created this task',
          createdAt: new Date(),
        },
      ],
    });

    await task.save();

    const populatedTask = await Task.findById(task._id)
      .populate('assignedTo', 'name email role avatar')
      .populate('projectId', 'title');

    // Broadcast creation
    emitToProject(projectId.toString(), 'task_created', populatedTask);

    res.status(201).json(populatedTask);
  } catch (err) {
    next(err);
  }
};

export const updateTask = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, description, assignedTo, priority, status, dueDate } = req.body;

    const task = await Task.findById(id);
    if (!task) {
      res.status(404).json({ message: 'Task not found' });
      return;
    }

    const project = await Project.findById(task.projectId);
    if (!project) {
      res.status(404).json({ message: 'Associated project not found' });
      return;
    }

    // Role Guard: Members can only update Status, other fields require Admin
    const user = await User.findById(req.user!.id);
    const userName = user ? user.name : 'User';

    if (req.user!.role !== 'admin') {
      const isMember = project.members.some(m => m.toString() === req.user!.id);
      if (!isMember) {
        res.status(403).json({ message: 'You are not a member of this project' });
        return;
      }

      // Check if trying to edit administrative fields
      if (title || description || assignedTo || priority || dueDate) {
        res.status(403).json({ message: 'Only Admins can edit task details. Members can only update status.' });
        return;
      }
    }

    let changedString = '';

    if (status && status !== task.status) {
      changedString = `changed status from "${task.status}" to "${status}"`;
      task.status = status;
    }

    if (req.user!.role === 'admin') {
      if (title && title !== task.title) {
        changedString += changedString ? ', ' : '';
        changedString += `updated title to "${title}"`;
        task.title = title;
      }
      if (description && description !== task.description) {
        changedString += changedString ? ', ' : '';
        changedString += 'updated description';
        task.description = description;
      }
      if (assignedTo && assignedTo.toString() !== task.assignedTo.toString()) {
        const newAssignee = await User.findById(assignedTo);
        changedString += changedString ? ', ' : '';
        changedString += `reassigned to ${newAssignee ? newAssignee.name : 'someone else'}`;
        task.assignedTo = assignedTo;
      }
      if (priority && priority !== task.priority) {
        changedString += changedString ? ', ' : '';
        changedString += `changed priority to "${priority}"`;
        task.priority = priority;
      }
      if (dueDate && new Date(dueDate).getTime() !== new Date(task.dueDate).getTime()) {
        changedString += changedString ? ', ' : '';
        changedString += `changed due date to ${new Date(dueDate).toLocaleDateString()}`;
        task.dueDate = dueDate;
      }
    }

    if (changedString) {
      task.activityLogs.push({
        user: req.user!.id as any,
        userName,
        action: changedString,
        createdAt: new Date(),
      });
    }

    await task.save();

    const populatedTask = await Task.findById(task._id)
      .populate('assignedTo', 'name email role avatar')
      .populate('projectId', 'title');

    // Broadcast update
    emitToProject(task.projectId.toString(), 'task_updated', populatedTask);

    res.json(populatedTask);
  } catch (err) {
    next(err);
  }
};

export const deleteTask = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    const task = await Task.findById(id);
    if (!task) {
      res.status(404).json({ message: 'Task not found' });
      return;
    }

    const projectId = task.projectId.toString();
    await task.deleteOne();

    // Broadcast deletion
    emitToProject(projectId, 'task_deleted', { taskId: id });

    res.json({ message: 'Task deleted successfully' });
  } catch (err) {
    next(err);
  }
};

export const addComment = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { text } = req.body;

    if (!text || text.trim() === '') {
      res.status(400).json({ message: 'Comment text is required' });
      return;
    }

    const task = await Task.findById(id);
    if (!task) {
      res.status(404).json({ message: 'Task not found' });
      return;
    }

    const user = await User.findById(req.user!.id);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const comment = {
      user: user._id as any,
      userName: user.name,
      text,
      createdAt: new Date(),
    };

    task.comments.push(comment);
    task.activityLogs.push({
      user: user._id as any,
      userName: user.name,
      action: 'added a comment',
      createdAt: new Date(),
    });

    await task.save();

    const populatedTask = await Task.findById(task._id)
      .populate('assignedTo', 'name email role avatar')
      .populate('projectId', 'title');

    // Broadcast update
    emitToProject(task.projectId.toString(), 'task_updated', populatedTask);

    res.json(populatedTask);
  } catch (err) {
    next(err);
  }
};

export const deleteComment = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { taskId, commentId } = req.params;

    const task = await Task.findById(taskId);
    if (!task) {
      res.status(404).json({ message: 'Task not found' });
      return;
    }

    const user = await User.findById(req.user!.id);
    const userName = user ? user.name : 'User';

    const commentIndex = task.comments.findIndex((c) => c._id!.toString() === commentId);
    if (commentIndex === -1) {
      res.status(404).json({ message: 'Comment not found' });
      return;
    }

    const comment = task.comments[commentIndex];

    // Auth validation: Only admin or the author of comment can delete it
    if (req.user!.role !== 'admin' && comment.user.toString() !== req.user!.id) {
      res.status(403).json({ message: 'Unauthorized to delete this comment' });
      return;
    }

    task.comments.splice(commentIndex, 1);
    task.activityLogs.push({
      user: req.user!.id as any,
      userName,
      action: 'deleted a comment',
      createdAt: new Date(),
    });

    await task.save();

    const populatedTask = await Task.findById(task._id)
      .populate('assignedTo', 'name email role avatar')
      .populate('projectId', 'title');

    // Broadcast update
    emitToProject(task.projectId.toString(), 'task_updated', populatedTask);

    res.json(populatedTask);
  } catch (err) {
    next(err);
  }
};

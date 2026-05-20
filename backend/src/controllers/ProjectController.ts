import { Response, NextFunction } from 'express';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import { AuthRequest } from '../middleware/auth.js';
import { emitToProject } from '../config/socket.js';

export const getProjects = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    let query: any = {};
    
    // If not an admin, only show projects they created or are a member of
    if (req.user!.role !== 'admin') {
      query = {
        $or: [
          { createdBy: req.user!.id },
          { members: req.user!.id }
        ]
      };
    }

    const projects = await Project.find(query)
      .populate('createdBy', 'name email role avatar')
      .populate('members', 'name email role avatar')
      .sort({ createdAt: -1 });

    res.json(projects);
  } catch (err) {
    next(err);
  }
};

export const getProjectById = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const project = await Project.findById(id)
      .populate('createdBy', 'name email role avatar')
      .populate('members', 'name email role avatar');

    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    // Verify member permissions if not admin
    if (req.user!.role !== 'admin') {
      const isMember = project.members.some((member: any) => member._id.toString() === req.user!.id);
      const isCreator = project.createdBy._id.toString() === req.user!.id;
      if (!isMember && !isCreator) {
        res.status(403).json({ message: 'Access denied to this project' });
        return;
      }
    }

    res.json(project);
  } catch (err) {
    next(err);
  }
};

export const createProject = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { title, description, members, status, dueDate } = req.body;

    const project = new Project({
      title,
      description,
      createdBy: req.user!.id,
      members: members || [],
      status: status || 'active',
      dueDate,
    });

    await project.save();

    const populatedProject = await Project.findById(project._id)
      .populate('createdBy', 'name email role avatar')
      .populate('members', 'name email role avatar');

    res.status(201).json(populatedProject);
  } catch (err) {
    next(err);
  }
};

export const updateProject = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, description, members, status, dueDate } = req.body;

    const project = await Project.findById(id);
    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    project.title = title || project.title;
    project.description = description || project.description;
    project.members = members !== undefined ? members : project.members;
    project.status = status || project.status;
    project.dueDate = dueDate || project.dueDate;

    await project.save();

    const populatedProject = await Project.findById(project._id)
      .populate('createdBy', 'name email role avatar')
      .populate('members', 'name email role avatar');

    // Notify rooms of the change
    emitToProject(project._id.toString(), 'project_updated', populatedProject);

    res.json(populatedProject);
  } catch (err) {
    next(err);
  }
};

export const deleteProject = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    const project = await Project.findById(id);
    if (!project) {
      res.status(404).json({ message: 'Project not found' });
      return;
    }

    // Delete all tasks in the project
    await Task.deleteMany({ projectId: id });
    await project.deleteOne();

    // Broadcast deletion
    emitToProject(id, 'project_deleted', { projectId: id });

    res.json({ message: 'Project and all associated tasks deleted successfully' });
  } catch (err) {
    next(err);
  }
};

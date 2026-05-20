import { Router } from 'express';
import {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
} from '../controllers/ProjectController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validator.js';
import { ProjectSchema } from '../utils/validationSchemas.js';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/', getProjects);
router.get('/:id', getProjectById);
router.post('/', requireAdmin, validateRequest(ProjectSchema), createProject);
router.put('/:id', requireAdmin, validateRequest(ProjectSchema), updateProject);
router.delete('/:id', requireAdmin, deleteProject);

export default router;

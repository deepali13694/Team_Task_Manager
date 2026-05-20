import { Router } from 'express';
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  addComment,
  deleteComment,
} from '../controllers/TaskController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validator.js';
import { TaskSchema } from '../utils/validationSchemas.js';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/', getTasks);
router.post('/', requireAdmin, validateRequest(TaskSchema), createTask);
router.put('/:id', updateTask); // Members can update status, Admin can update anything. Handled in controller.
router.delete('/:id', requireAdmin, deleteTask);

// Comments endpoints
router.post('/:id/comments', addComment);
router.delete('/:taskId/comments/:commentId', deleteComment);

export default router;

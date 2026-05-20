import { Router } from 'express';
import { getUsers, updateUserRole, deleteUser } from '../controllers/UserController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();

// All user management routes require admin rights
router.use(authenticate);
router.use(requireAdmin);

router.get('/', getUsers);
router.put('/role', updateUserRole);
router.delete('/:id', deleteUser);

export default router;

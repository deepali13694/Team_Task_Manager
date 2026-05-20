import { Router } from 'express';
import { register, login, me } from '../controllers/AuthController.js';
import { authenticate } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validator.js';
import { RegisterSchema, LoginSchema } from '../utils/validationSchemas.js';

const router = Router();

router.post('/register', validateRequest(RegisterSchema), register);
router.post('/login', validateRequest(LoginSchema), login);
router.get('/me', authenticate, me);

export default router;

import { Response, NextFunction } from 'express';
import User from '../models/User.js';
import { AuthRequest } from '../middleware/auth.js';

export const getUsers = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    // Admin only is enforced at the route level, but populate anyway
    const users = await User.find({}).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    next(err);
  }
};

export const updateUserRole = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { userId, role } = req.body;

    if (!userId || !role || !['admin', 'member'].includes(role)) {
      res.status(400).json({ message: 'Invalid user ID or role parameter' });
      return;
    }

    // Prevent removing own admin role to prevent lockout
    if (userId === req.user!.id && role !== 'admin') {
      res.status(400).json({ message: 'You cannot downgrade your own admin privilege' });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    user.role = role;
    await user.save();

    const updatedUser = await User.findById(userId).select('-password');
    res.json(updatedUser);
  } catch (err) {
    next(err);
  }
};

export const deleteUser = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    if (id === req.user!.id) {
      res.status(400).json({ message: 'You cannot delete your own account' });
      return;
    }

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    await user.deleteOne();
    res.json({ message: 'User removed from workspace successfully' });
  } catch (err) {
    next(err);
  }
};

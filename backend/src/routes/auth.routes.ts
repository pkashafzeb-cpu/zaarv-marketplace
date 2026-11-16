import { Router } from 'express';
import { register, login, forgotPassword, resetPassword } from '../controllers/auth.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

// Public routes
router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

// Example of a protected route to test auth
router.get('/me', requireAuth, (req, res) => {
  res.status(200).json({ success: true, user: req.user });
});

// Example of an admin-only route to test RBAC
router.get('/admin-only', requireAuth, requireRole(['ADMIN']), (req, res) => {
  res.status(200).json({ success: true, message: 'Welcome Admin' });
});

export default router;

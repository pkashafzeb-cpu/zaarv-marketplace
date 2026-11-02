import { Router } from 'express';
import { getAllUsers, toggleUserStatus } from '../controllers/adminUser.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

// Only ADMIN can access these routes
router.get('/', requireAuth, requireRole(['ADMIN']), getAllUsers);
router.patch('/:userId/status', requireAuth, requireRole(['ADMIN']), toggleUserStatus);

export default router;

import { Router } from 'express';
import { 
  getMyNotifications, 
  getUnreadCount, 
  markAsRead, 
  markAllAsRead 
} from '../controllers/notification.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

// Protected routes (any authenticated user: CUSTOMER, SELLER, ADMIN)
router.get('/', requireAuth, getMyNotifications);
router.get('/unread-count', requireAuth, getUnreadCount);
router.patch('/mark-all-read', requireAuth, markAllAsRead);
router.patch('/:id/read', requireAuth, markAsRead);

export default router;

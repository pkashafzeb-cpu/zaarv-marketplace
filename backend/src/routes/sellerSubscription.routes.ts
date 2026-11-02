import { Router } from 'express';
import { activateSubscription } from '../controllers/sellerSubscription.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

// Seller activates their subscription
router.post('/activate', requireAuth, requireRole(['SELLER']), activateSubscription);

export default router;

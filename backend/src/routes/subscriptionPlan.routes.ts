import { Router } from 'express';
import { getPlans, createPlan, updatePlan } from '../controllers/subscriptionPlan.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

// Public (Sellers can view active plans)
router.get('/', getPlans);

// Admin-only routes
router.post('/', requireAuth, requireRole(['ADMIN']), createPlan);
router.put('/:id', requireAuth, requireRole(['ADMIN']), updatePlan);

export default router;

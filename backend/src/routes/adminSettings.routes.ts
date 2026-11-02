import { Router } from 'express';
import { getSettings, updateSettings } from '../controllers/adminSettings.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

// Only ADMIN can view and update these settings
router.get('/', requireAuth, requireRole(['ADMIN']), getSettings);
router.put('/', requireAuth, requireRole(['ADMIN']), updateSettings);

export default router;

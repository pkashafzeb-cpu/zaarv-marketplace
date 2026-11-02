import { Router } from 'express';
import { upsertStore } from '../controllers/store.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

// Seller updates their store
router.post('/', requireAuth, requireRole(['SELLER']), upsertStore);

export default router;

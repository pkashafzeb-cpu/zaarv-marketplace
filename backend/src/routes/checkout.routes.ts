import { Router } from 'express';
import { checkout } from '../controllers/checkout.controller';
import { handlePaymentWebhook } from '../controllers/webhook.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

// Customer checkout
router.post('/', requireAuth, requireRole(['CUSTOMER']), checkout);
router.post('/initialize', requireAuth, requireRole(['CUSTOMER']), checkout);

// Payment webhook (no auth — called by the payment provider, validated via signature)
router.post('/webhook', handlePaymentWebhook);

export default router;

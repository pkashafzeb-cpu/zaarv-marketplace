import { Router } from 'express';
import {
  openDispute,
  getSellerDisputes,
  sellerRespondDispute,
  getDisputes,
  resolveDispute
} from '../controllers/dispute.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { uploadEvidence } from '../middleware/upload.middleware';

const router = Router();

// Customer opens a dispute / return request
router.post('/', requireAuth, requireRole(['CUSTOMER']), uploadEvidence.single('evidence'), openDispute);

// Seller routes (Task 3.4)
router.get('/seller', requireAuth, requireRole(['SELLER']), getSellerDisputes);
router.post('/respond', requireAuth, requireRole(['SELLER']), uploadEvidence.single('evidence'), sellerRespondDispute);

// Admin views all disputes
router.get('/', requireAuth, requireRole(['ADMIN']), getDisputes);

// Admin resolves dispute
router.patch('/:disputeId/resolve', requireAuth, requireRole(['ADMIN']), resolveDispute);

export default router;

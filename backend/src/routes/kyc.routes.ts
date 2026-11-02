import { Router } from 'express';
import { submitKYC, getPendingKYC, updateKYCStatus, getMyKYCStatus, serveKYCFile } from '../controllers/kyc.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { uploadKYC } from '../middleware/upload.middleware';

const router = Router();

// Seller routes
router.post('/submit', requireAuth, requireRole(['SELLER']), uploadKYC.fields([{ name: 'cnicFront', maxCount: 1 }, { name: 'cnicBack', maxCount: 1 }, { name: 'utilityBill', maxCount: 1 }]), submitKYC);
router.get('/my-status', requireAuth, requireRole(['SELLER', 'ADMIN']), getMyKYCStatus);

// Secure file serving - only authenticated ADMIN or owning SELLER
router.get('/file/:filename', requireAuth, serveKYCFile);

// Admin routes
router.get('/pending', requireAuth, requireRole(['ADMIN']), getPendingKYC);
router.patch('/:id/status', requireAuth, requireRole(['ADMIN']), updateKYCStatus);

export default router;

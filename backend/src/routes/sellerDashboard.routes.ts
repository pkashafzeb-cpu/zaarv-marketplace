import { Router } from 'express';
import { 
  getSellerDashboard, 
  getAdminDashboardStats, 
  getSellerBalances, 
  createPayout, 
  getPayouts,
  sellerRequestPayout,
  adminReviewPayout,
  getSellerPayoutHistory,
  getSellerLedger,
  createManualRefund,
  getRefundRecords,
  createCommissionAdjustment,
  getCommissionAdjustments
} from '../controllers/sellerDashboard.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

// ==========================================
// SELLER FINANCIAL ROUTES (SELLER only)
// ==========================================
router.get('/dashboard', requireAuth, requireRole(['SELLER']), getSellerDashboard);
router.get('/ledger', requireAuth, requireRole(['SELLER']), getSellerLedger);
router.get('/my-payouts', requireAuth, requireRole(['SELLER']), getSellerPayoutHistory);
router.post('/payout-request', requireAuth, requireRole(['SELLER']), sellerRequestPayout);

// ==========================================
// ADMIN FINANCIAL MANAGEMENT ROUTES (ADMIN only)
// ==========================================
router.get('/admin-stats', requireAuth, requireRole(['ADMIN']), getAdminDashboardStats);
router.get('/balances', requireAuth, requireRole(['ADMIN']), getSellerBalances);

// Payouts
router.post('/payouts', requireAuth, requireRole(['ADMIN']), createPayout);
router.get('/payouts', requireAuth, requireRole(['ADMIN']), getPayouts);
router.patch('/payouts/:id/status', requireAuth, requireRole(['ADMIN']), adminReviewPayout);

// Manual Refunds
router.post('/refunds', requireAuth, requireRole(['ADMIN']), createManualRefund);
router.get('/refunds', requireAuth, requireRole(['ADMIN']), getRefundRecords);

// Commission Adjustments
router.post('/commission-adjustments', requireAuth, requireRole(['ADMIN']), createCommissionAdjustment);
router.get('/commission-adjustments', requireAuth, requireRole(['ADMIN']), getCommissionAdjustments);

export default router;

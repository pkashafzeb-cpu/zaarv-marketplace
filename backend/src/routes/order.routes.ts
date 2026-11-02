import { Router } from 'express';
import {
  getMyOrders, 
  getOrderDetail, 
  getSellerOrders,
  updateFulfillmentStatus,
  addTracking, 
  addTrackingMilestone,
  updateTrackingStatus,
  requestCancellation,
  reviewCancellation,
  cancelOrder,
  requestReturn,
  updateReturnStatus,
  getSellerReturns,
  adminGetAllOrders, 
  adminGetAllShipments,
  adminGetCancellations,
  adminGetAllReturns,
  adminGetPayments, 
  adminMarkPaymentCollected
} from '../controllers/order.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { uploadEvidence } from '../middleware/upload.middleware';

const router = Router();

// ==========================================
// CUSTOMER ROUTES
// ==========================================
router.get('/my-orders', requireAuth, requireRole(['CUSTOMER']), getMyOrders);
router.get('/my-orders/:id', requireAuth, requireRole(['CUSTOMER']), getOrderDetail);
router.post('/my-orders/:id/cancel', requireAuth, requireRole(['CUSTOMER']), cancelOrder);
router.post('/cancel-request', requireAuth, requireRole(['CUSTOMER']), requestCancellation);
router.post('/return-request', requireAuth, requireRole(['CUSTOMER']), uploadEvidence.single('evidence'), requestReturn);

// ==========================================
// SELLER ROUTES
// ==========================================
router.get('/seller-orders', requireAuth, requireRole(['SELLER']), getSellerOrders);
router.patch('/seller-orders/:sellerOrderId/status', requireAuth, requireRole(['SELLER', 'ADMIN']), updateFulfillmentStatus);
router.post('/tracking', requireAuth, requireRole(['SELLER']), addTracking);
router.post('/tracking/:shipmentId/milestone', requireAuth, requireRole(['SELLER', 'ADMIN']), addTrackingMilestone);
router.patch('/tracking/:shipmentId', requireAuth, requireRole(['SELLER', 'ADMIN']), updateTrackingStatus);
router.patch('/cancellations/:cancellationId/review', requireAuth, requireRole(['SELLER', 'ADMIN']), reviewCancellation);
router.get('/seller-returns', requireAuth, requireRole(['SELLER']), getSellerReturns);
router.patch('/returns/:returnRequestId/status', requireAuth, requireRole(['SELLER', 'ADMIN', 'CUSTOMER']), updateReturnStatus);

// ==========================================
// ADMIN ROUTES
// ==========================================
router.get('/admin/all', requireAuth, requireRole(['ADMIN']), adminGetAllOrders);
router.get('/admin/shipments', requireAuth, requireRole(['ADMIN']), adminGetAllShipments);
router.get('/admin/cancellations', requireAuth, requireRole(['ADMIN']), adminGetCancellations);
router.get('/admin/returns', requireAuth, requireRole(['ADMIN']), adminGetAllReturns);
router.get('/admin/payments', requireAuth, requireRole(['ADMIN']), adminGetPayments);
router.patch('/admin/payments/:id/mark-collected', requireAuth, requireRole(['ADMIN']), adminMarkPaymentCollected);

export default router;

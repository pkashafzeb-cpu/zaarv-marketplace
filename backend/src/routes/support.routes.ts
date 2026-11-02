import { Router } from 'express';
import { createReview } from '../controllers/review.controller';
import { openDispute, getSellerDisputes, sellerRespondDispute, getDisputes, resolveDispute } from '../controllers/dispute.controller';
import { createTicket, getMyTickets, getAllTickets, updateTicketStatus } from '../controllers/support.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

// Reviews (Customer only)
router.post('/reviews', requireAuth, requireRole(['CUSTOMER']), createReview);

// Disputes
router.post('/disputes', requireAuth, requireRole(['CUSTOMER']), openDispute);
router.get('/disputes/seller', requireAuth, requireRole(['SELLER']), getSellerDisputes);
router.post('/disputes/respond', requireAuth, requireRole(['SELLER']), sellerRespondDispute);
router.get('/disputes', requireAuth, requireRole(['ADMIN']), getDisputes);
router.patch('/disputes/:disputeId', requireAuth, requireRole(['ADMIN']), resolveDispute);

// Support Tickets
router.post('/tickets', requireAuth, createTicket); // Both customers and sellers
router.get('/tickets/mine', requireAuth, getMyTickets);
router.get('/tickets/all', requireAuth, requireRole(['ADMIN']), getAllTickets);
router.patch('/tickets/:id', requireAuth, requireRole(['ADMIN']), updateTicketStatus);

export default router;

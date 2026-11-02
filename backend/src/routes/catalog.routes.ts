import { Router } from 'express';
import { 
  browseProducts, 
  getProductDetail, 
  getStorePublic, 
  advancedSearchProducts 
} from '../controllers/catalog.controller';
import { 
  createReview, 
  updateReview, 
  deleteReview, 
  getProductReviews, 
  checkReviewEligibility, 
  markReviewHelpful 
} from '../controllers/review.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

// ==========================================
// PUBLIC CATALOG & SEARCH ROUTES
// ==========================================
router.get('/products', browseProducts);
router.get('/products/search', advancedSearchProducts);
router.get('/products/:id', getProductDetail);
router.get('/products/:productId/reviews', getProductReviews);
router.get('/stores/:sellerId', getStorePublic);

// ==========================================
// REVIEWS & RATINGS (Verified Customer)
// ==========================================
router.get('/products/:productId/review-eligibility', requireAuth, requireRole(['CUSTOMER']), checkReviewEligibility);
router.post('/products/:productId/reviews', requireAuth, requireRole(['CUSTOMER']), (req, res) => {
  req.body.productId = req.params.productId;
  return createReview(req, res);
});
router.put('/reviews/:reviewId', requireAuth, requireRole(['CUSTOMER']), updateReview);
router.delete('/reviews/:reviewId', requireAuth, requireRole(['CUSTOMER', 'ADMIN']), deleteReview);
router.post('/reviews/:reviewId/helpful', markReviewHelpful);

export default router;

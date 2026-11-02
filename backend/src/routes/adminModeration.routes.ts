import { Router } from 'express';
import { 
  getAdminReviews, 
  moderateReview, 
  getAdminProducts, 
  moderateProduct, 
  getAdminStores,
  moderateStore 
} from '../controllers/adminModeration.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

// All routes strictly restricted to ADMIN
router.use(requireAuth, requireRole(['ADMIN']));

// Product listings moderation
router.get('/products', getAdminProducts);
router.patch('/products/:productId', moderateProduct);

// Customer reviews moderation
router.get('/reviews', getAdminReviews);
router.patch('/reviews/:reviewId', moderateReview);

// Storefront moderation
router.get('/stores', getAdminStores);
router.patch('/stores/:storeId', moderateStore);

export default router;

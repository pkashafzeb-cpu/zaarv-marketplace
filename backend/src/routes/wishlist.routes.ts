import { Router } from 'express';
import { 
  getWishlist, 
  addToWishlist, 
  removeFromWishlist, 
  checkWishlistStatus 
} from '../controllers/wishlist.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

// Wishlist is customer-focused
router.get('/', requireAuth, requireRole(['CUSTOMER']), getWishlist);
router.post('/add', requireAuth, requireRole(['CUSTOMER']), addToWishlist);
router.delete('/:productId', requireAuth, requireRole(['CUSTOMER']), removeFromWishlist);
router.get('/check/:productId', requireAuth, requireRole(['CUSTOMER']), checkWishlistStatus);

export default router;

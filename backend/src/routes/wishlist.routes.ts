import { Router } from 'express';
import { 
  getWishlist, 
  addToWishlist, 
  removeFromWishlist, 
  checkWishlistStatus 
} from '../controllers/wishlist.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

// Wishlist is available for any authenticated user
router.get('/', requireAuth, requireRole(['CUSTOMER', 'SELLER', 'ADMIN']), getWishlist);
router.post('/add', requireAuth, requireRole(['CUSTOMER', 'SELLER', 'ADMIN']), addToWishlist);
router.delete('/:productId', requireAuth, requireRole(['CUSTOMER', 'SELLER', 'ADMIN']), removeFromWishlist);
router.get('/check/:productId', requireAuth, requireRole(['CUSTOMER', 'SELLER', 'ADMIN']), checkWishlistStatus);

export default router;

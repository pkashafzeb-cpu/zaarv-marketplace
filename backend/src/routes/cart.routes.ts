import { Router } from 'express';
import { getCart, addToCart, updateCartItem, removeFromCart } from '../controllers/cart.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

// All cart routes require authenticated customer
router.get('/', requireAuth, requireRole(['CUSTOMER']), getCart);
router.post('/add', requireAuth, requireRole(['CUSTOMER']), addToCart);
router.put('/item/:itemId', requireAuth, requireRole(['CUSTOMER']), updateCartItem);
router.put('/items/:itemId', requireAuth, requireRole(['CUSTOMER']), updateCartItem);
router.delete('/item/:itemId', requireAuth, requireRole(['CUSTOMER']), removeFromCart);
router.delete('/items/:itemId', requireAuth, requireRole(['CUSTOMER']), removeFromCart);

export default router;

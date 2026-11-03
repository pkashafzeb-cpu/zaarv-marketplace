import { Router } from 'express';
import { 
    upsertProduct, 
    getSellerProducts, 
    getSellerProduct,
    toggleSellerProductStatus,
    getPendingProducts, 
    updateProductStatus,
    deleteProduct
} from '../controllers/product.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { uploadProduct } from '../middleware/upload.middleware';

const router = Router();

// Seller Routes
router.get('/my-products', requireAuth, requireRole(['SELLER']), getSellerProducts);
router.get('/my-products/:id', requireAuth, requireRole(['SELLER']), getSellerProduct);
router.post('/upsert', requireAuth, requireRole(['SELLER']), uploadProduct.array('images', 12), upsertProduct);
router.patch('/:id/toggle-status', requireAuth, requireRole(['SELLER']), toggleSellerProductStatus);
router.delete('/:id', requireAuth, requireRole(['SELLER', 'ADMIN']), deleteProduct);

// Admin Routes
router.get('/pending', requireAuth, requireRole(['ADMIN']), getPendingProducts);
router.patch('/:id/status', requireAuth, requireRole(['ADMIN']), updateProductStatus);

export default router;

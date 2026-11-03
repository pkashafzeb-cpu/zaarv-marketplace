import { Router } from 'express';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../controllers/category.controller';
import { 
  getCategoryAttributes, 
  createCategoryAttribute, 
  deleteCategoryAttribute 
} from '../controllers/categoryAttribute.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

// Public route to view categories
router.get('/', getCategories);

// Category Attributes
router.get('/:categoryId/attributes', getCategoryAttributes);
router.post('/:categoryId/attributes', requireAuth, requireRole(['ADMIN']), createCategoryAttribute);
router.delete('/attributes/:attributeId', requireAuth, requireRole(['ADMIN']), deleteCategoryAttribute);

// Admin-only routes for category management
router.post('/', requireAuth, requireRole(['ADMIN']), createCategory);
router.put('/:id', requireAuth, requireRole(['ADMIN']), updateCategory);
router.delete('/:id', requireAuth, requireRole(['ADMIN']), deleteCategory);

export default router;

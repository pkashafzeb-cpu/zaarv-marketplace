import { Router } from 'express';
import { getProfile, updateProfile, changePassword, getAddresses, addAddress, updateAddress, deleteAddress } from '../controllers/customer.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

// All customer routes require authentication
router.get('/profile', requireAuth, getProfile);
router.put('/profile', requireAuth, updateProfile);
router.put('/password', requireAuth, changePassword);
router.get('/addresses', requireAuth, getAddresses);
router.post('/addresses', requireAuth, addAddress);
router.put('/addresses/:id', requireAuth, updateAddress);
router.delete('/addresses/:id', requireAuth, deleteAddress);

export default router;

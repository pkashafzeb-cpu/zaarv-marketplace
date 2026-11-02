import { Router } from 'express';
import { 
  getShippingProfiles, 
  upsertShippingProfile, 
  deleteShippingProfile, 
  getReturnProfiles, 
  upsertReturnProfile,
  deleteReturnProfile
} from '../controllers/listingProfile.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

// Shipping Profiles
router.get('/shipping-profiles', requireAuth, requireRole(['SELLER']), getShippingProfiles);
router.post('/shipping-profiles', requireAuth, requireRole(['SELLER']), upsertShippingProfile);
router.delete('/shipping-profiles/:id', requireAuth, requireRole(['SELLER']), deleteShippingProfile);

// Return Profiles
router.get('/return-profiles', requireAuth, requireRole(['SELLER']), getReturnProfiles);
router.post('/return-profiles', requireAuth, requireRole(['SELLER']), upsertReturnProfile);
router.delete('/return-profiles/:id', requireAuth, requireRole(['SELLER']), deleteReturnProfile);

export default router;

import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Seller creates or updates their store
export const upsertStore = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const { name, description, logoUrl, returnPolicy, shippingPolicy } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, error: 'Store name is required' });
    }

    // 1. Ensure KYC is approved
    const kyc = await prisma.kYCVerification.findUnique({ where: { sellerId } });
    if (!kyc || kyc.status !== 'APPROVED') {
      return res.status(403).json({ success: false, error: 'KYC must be approved before creating a store' });
    }

    // 2. Ensure Subscription is active
    const subscription = await prisma.sellerSubscription.findUnique({ where: { sellerId } });
    if (!subscription || !subscription.isActive || subscription.endDate < new Date()) {
      return res.status(403).json({ success: false, error: 'Active subscription required before creating a store' });
    }

    // 3. Upsert store
    const store = await prisma.store.upsert({
      where: { sellerId },
      update: { name, description, logoUrl, returnPolicy, shippingPolicy },
      create: { sellerId, name, description, logoUrl, returnPolicy, shippingPolicy }
    });

    return res.status(200).json({ success: true, data: store });
  } catch (error) {
    console.error('Error upserting store:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

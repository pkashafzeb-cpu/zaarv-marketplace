import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Seller activates a subscription plan after KYC approval
export const activateSubscription = async (req: Request, res: Response) => {
  try {
    const { planId, paymentRef } = req.body;
    const sellerId = req.user!.userId;

    // 1. Ensure KYC is approved before allowing subscription activation
    const kyc = await prisma.kYCVerification.findUnique({ where: { sellerId } });
    if (!kyc || kyc.status !== 'APPROVED') {
      return res.status(403).json({ success: false, error: 'KYC must be approved before subscribing' });
    }

    // 2. Fetch the plan
    const plan = await prisma.subscriptionPlan.findUnique({ where: { id: planId } });
    if (!plan || !plan.isActive) {
      return res.status(404).json({ success: false, error: 'Plan not found or inactive' });
    }

    // 3. Calculate Dates
    const startDate = new Date();
    const endDate = new Date();
    if (plan.billingPeriod === 'MONTHLY') {
      endDate.setMonth(endDate.getMonth() + 1);
    } else if (plan.billingPeriod === 'YEARLY') {
      endDate.setFullYear(endDate.getFullYear() + 1);
    } else {
      endDate.setDate(endDate.getDate() + 30); // Default fallback
    }

    // 4. Create or update subscription
    const subscription = await prisma.sellerSubscription.upsert({
      where: { sellerId },
      update: {
        planId,
        startDate,
        endDate,
        isActive: true,
        paymentRef
      },
      create: {
        sellerId,
        planId,
        startDate,
        endDate,
        isActive: true,
        paymentRef
      }
    });

    return res.status(200).json({ success: true, data: subscription });
  } catch (error) {
    console.error('Error activating subscription:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

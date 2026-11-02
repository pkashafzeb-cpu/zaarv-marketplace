import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Get seller's shipping profiles
export const getShippingProfiles = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const profiles = await prisma.shippingProfile.findMany({
      where: { sellerId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }]
    });
    return res.status(200).json({ success: true, data: profiles });
  } catch (error) {
    console.error('Error fetching shipping profiles:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Create or update shipping profile
export const upsertShippingProfile = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const { 
      id, 
      name, 
      processingTime, 
      domesticCarrier, 
      domesticCostCents, 
      expressCostCents, 
      freeShipping,
      internationalRates,
      isDefault 
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Profile name is required' });
    }

    const costCents = Boolean(freeShipping) ? 0 : Math.max(0, parseInt(domesticCostCents || '0', 10));
    const expressCents = expressCostCents !== undefined && expressCostCents !== null && expressCostCents !== ''
      ? Math.max(0, parseInt(expressCostCents, 10))
      : null;

    const setDefault = Boolean(isDefault);

    // If marked as default, clear default status from other profiles of this seller
    if (setDefault) {
      await prisma.shippingProfile.updateMany({
        where: { sellerId, isDefault: true },
        data: { isDefault: false }
      });
    }

    if (id) {
      const existing = await prisma.shippingProfile.findUnique({ where: { id } });
      if (!existing || existing.sellerId !== sellerId) {
        return res.status(403).json({ success: false, error: 'Unauthorized to edit this profile' });
      }
      const updated = await prisma.shippingProfile.update({
        where: { id },
        data: {
          name: name.trim(),
          processingTime: processingTime || '1-2 business days',
          domesticCarrier: domesticCarrier || null,
          domesticCostCents: costCents,
          expressCostCents: expressCents,
          freeShipping: Boolean(freeShipping),
          internationalRates: internationalRates || null,
          isDefault: setDefault
        }
      });
      return res.status(200).json({ success: true, data: updated });
    } else {
      const created = await prisma.shippingProfile.create({
        data: {
          sellerId,
          name: name.trim(),
          processingTime: processingTime || '1-2 business days',
          domesticCarrier: domesticCarrier || null,
          domesticCostCents: costCents,
          expressCostCents: expressCents,
          freeShipping: Boolean(freeShipping),
          internationalRates: internationalRates || null,
          isDefault: setDefault
        }
      });
      return res.status(201).json({ success: true, data: created });
    }
  } catch (error) {
    console.error('Error saving shipping profile:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Delete shipping profile
export const deleteShippingProfile = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const { id } = req.params;
    const existing = await prisma.shippingProfile.findUnique({ where: { id } });
    if (!existing || existing.sellerId !== sellerId) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    // Safely unassign from products before deleting
    await prisma.product.updateMany({
      where: { shippingProfileId: id },
      data: { shippingProfileId: null }
    });

    await prisma.shippingProfile.delete({ where: { id } });
    return res.status(200).json({ success: true, message: 'Shipping profile deleted' });
  } catch (error) {
    console.error('Error deleting shipping profile:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Get seller's return profiles
export const getReturnProfiles = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const profiles = await prisma.returnProfile.findMany({
      where: { sellerId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }]
    });
    return res.status(200).json({ success: true, data: profiles });
  } catch (error) {
    console.error('Error fetching return profiles:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Create or update return profile
export const upsertReturnProfile = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const { 
      id, 
      name, 
      acceptReturns, 
      returnWindowDays, 
      returnShippingPaidBy, 
      refundMethod, 
      policyDetails, 
      isDefault 
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Profile name is required' });
    }

    const windowDays = Math.max(0, parseInt(returnWindowDays || '14', 10));
    const validShippingPaid = ['BUYER', 'SELLER'].includes(returnShippingPaidBy) ? returnShippingPaidBy : 'BUYER';
    const validRefundMethod = ['MONEY_BACK', 'REPLACEMENT', 'EXCHANGE'].includes(refundMethod) ? refundMethod : 'MONEY_BACK';
    const setDefault = Boolean(isDefault);

    // If marked as default, clear default status from other return profiles of this seller
    if (setDefault) {
      await prisma.returnProfile.updateMany({
        where: { sellerId, isDefault: true },
        data: { isDefault: false }
      });
    }

    if (id) {
      const existing = await prisma.returnProfile.findUnique({ where: { id } });
      if (!existing || existing.sellerId !== sellerId) {
        return res.status(403).json({ success: false, error: 'Unauthorized to edit this profile' });
      }
      const updated = await prisma.returnProfile.update({
        where: { id },
        data: {
          name: name.trim(),
          acceptReturns: Boolean(acceptReturns),
          returnWindowDays: windowDays,
          returnShippingPaidBy: validShippingPaid,
          refundMethod: validRefundMethod,
          policyDetails: policyDetails || null,
          isDefault: setDefault
        }
      });
      return res.status(200).json({ success: true, data: updated });
    } else {
      const created = await prisma.returnProfile.create({
        data: {
          sellerId,
          name: name.trim(),
          acceptReturns: Boolean(acceptReturns),
          returnWindowDays: windowDays,
          returnShippingPaidBy: validShippingPaid,
          refundMethod: validRefundMethod,
          policyDetails: policyDetails || null,
          isDefault: setDefault
        }
      });
      return res.status(201).json({ success: true, data: created });
    }
  } catch (error) {
    console.error('Error saving return profile:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Delete return profile
export const deleteReturnProfile = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const { id } = req.params;
    const existing = await prisma.returnProfile.findUnique({ where: { id } });
    if (!existing || existing.sellerId !== sellerId) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    // Safely unassign from products before deleting
    await prisma.product.updateMany({
      where: { returnProfileId: id },
      data: { returnProfileId: null }
    });

    await prisma.returnProfile.delete({ where: { id } });
    return res.status(200).json({ success: true, message: 'Return profile deleted' });
  } catch (error) {
    console.error('Error deleting return profile:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

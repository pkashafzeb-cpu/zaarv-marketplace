import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Get the current settings (or create defaults if none exist)
export const getSettings = async (req: Request, res: Response) => {
  try {
    let settings = await prisma.adminSettings.findFirst();
    
    if (!settings) {
      settings = await prisma.adminSettings.create({
        data: {
          platformCommissionRate: 0.05,
          perOrderChargeCents: 0,
          advertisingFeeRate: 0.0,
          globalReturnWindowDays: 14,
          refundDeductionRules: JSON.stringify({})
        }
      });
    }

    return res.status(200).json({ success: true, data: settings });
  } catch (error) {
    console.error('Error fetching settings:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Update the settings
export const updateSettings = async (req: Request, res: Response) => {
  try {
    const { 
      platformCommissionRate, 
      perOrderChargeCents, 
      advertisingFeeRate, 
      globalReturnWindowDays, 
      refundDeductionRules 
    } = req.body;

    let settings = await prisma.adminSettings.findFirst();
    
    if (!settings) {
      settings = await prisma.adminSettings.create({
        data: {
          platformCommissionRate: platformCommissionRate ?? 0.05,
          perOrderChargeCents: perOrderChargeCents ?? 0,
          advertisingFeeRate: advertisingFeeRate ?? 0.0,
          globalReturnWindowDays: globalReturnWindowDays ?? 14,
          refundDeductionRules: refundDeductionRules ? JSON.stringify(refundDeductionRules) : JSON.stringify({})
        }
      });
    } else {
      settings = await prisma.adminSettings.update({
        where: { id: settings.id },
        data: {
          platformCommissionRate: platformCommissionRate ?? settings.platformCommissionRate,
          perOrderChargeCents: perOrderChargeCents ?? settings.perOrderChargeCents,
          advertisingFeeRate: advertisingFeeRate ?? settings.advertisingFeeRate,
          globalReturnWindowDays: globalReturnWindowDays ?? settings.globalReturnWindowDays,
          refundDeductionRules: refundDeductionRules ? JSON.stringify(refundDeductionRules) : settings.refundDeductionRules
        }
      });
    }

    return res.status(200).json({ success: true, data: settings });
  } catch (error) {
    console.error('Error updating settings:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Get all plans (Public - Sellers need to see them to subscribe)
export const getPlans = async (req: Request, res: Response) => {
  try {
    const plans = await prisma.subscriptionPlan.findMany({
      where: { isActive: true }
    });
    return res.status(200).json({ success: true, data: plans });
  } catch (error) {
    console.error('Error fetching plans:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Create a new plan (ADMIN)
export const createPlan = async (req: Request, res: Response) => {
  try {
    const { name, priceCents, billingPeriod } = req.body;

    if (!name || !priceCents || !billingPeriod) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    const plan = await prisma.subscriptionPlan.create({
      data: { name, priceCents, billingPeriod }
    });

    return res.status(201).json({ success: true, data: plan });
  } catch (error) {
    console.error('Error creating plan:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Update plan (ADMIN)
export const updatePlan = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, priceCents, billingPeriod, isActive } = req.body;

    const plan = await prisma.subscriptionPlan.update({
      where: { id: id as string },
      data: { name, priceCents, billingPeriod, isActive }
    });

    return res.status(200).json({ success: true, data: plan });
  } catch (error) {
    console.error('Error updating plan:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

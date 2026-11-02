import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// Get customer profile
export const getProfile = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, email: true, firstName: true, lastName: true, role: true, createdAt: true
      }
    });
    return res.status(200).json({ success: true, data: user });
  } catch (error) {
    console.error('Error fetching profile:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Update customer profile
export const updateProfile = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { firstName, lastName } = req.body;

    const user = await prisma.user.update({
      where: { id: userId },
      data: { firstName, lastName },
      select: { id: true, email: true, firstName: true, lastName: true, role: true }
    });
    return res.status(200).json({ success: true, data: user });
  } catch (error) {
    console.error('Error updating profile:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Get customer addresses
export const getAddresses = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const addresses = await prisma.address.findMany({ where: { userId } });
    return res.status(200).json({ success: true, data: addresses });
  } catch (error) {
    console.error('Error fetching addresses:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Add a new address
export const addAddress = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { street, city, state, zip, country, isDefault } = req.body;

    if (!street || !city || !state || !zip || !country) {
      return res.status(400).json({ success: false, error: 'All address fields are required' });
    }

    // If this is default, unset any previous default
    if (isDefault) {
      await prisma.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false }
      });
    }

    const address = await prisma.address.create({
      data: { userId, street, city, state, zip, country, isDefault: isDefault || false }
    });
    return res.status(201).json({ success: true, data: address });
  } catch (error) {
    console.error('Error adding address:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Update an address (ownership check)
export const updateAddress = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;
    const { street, city, state, zip, country, isDefault } = req.body;

    const existing = await prisma.address.findUnique({ where: { id } });
    if (!existing || existing.userId !== userId) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    if (isDefault) {
      await prisma.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false }
      });
    }

    const address = await prisma.address.update({
      where: { id },
      data: { street, city, state, zip, country, isDefault }
    });
    return res.status(200).json({ success: true, data: address });
  } catch (error) {
    console.error('Error updating address:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Delete an address (ownership check)
export const deleteAddress = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;

    const existing = await prisma.address.findUnique({ where: { id } });
    if (!existing || existing.userId !== userId) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    await prisma.address.delete({ where: { id } });
    return res.status(200).json({ success: true, message: 'Address deleted' });
  } catch (error) {
    console.error('Error deleting address:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Change password
export const changePassword = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, error: 'Current and new password are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, error: 'New password must be at least 6 characters' });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Current password is incorrect' });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash }
    });

    return res.status(200).json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    console.error('Error changing password:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

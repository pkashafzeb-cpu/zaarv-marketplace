import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logAdminAction } from '../utils/audit.util';

const prisma = new PrismaClient();

// View all users
export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const { role } = req.query; // optional filter
    const users = await prisma.user.findMany({
      where: role ? { role: role as any } : undefined,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        createdAt: true
      }
    });
    return res.status(200).json({ success: true, data: users });
  } catch (error) {
    console.error('Error fetching users:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Suspend or Reactivate a user
export const toggleUserStatus = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({ success: false, error: 'isActive must be a boolean' });
    }

    const user = await prisma.user.update({
      where: { id: userId as string },
      data: { isActive },
      select: { id: true, email: true, isActive: true, role: true }
    });

    // Log the admin action
    // Note: req.user is guaranteed to exist because of requireAuth middleware
    await logAdminAction(
        req.user!.userId, 
        isActive ? 'REACTIVATE_USER' : 'SUSPEND_USER', 
        user.id, 
        { email: user.email, role: user.role }
    );

    return res.status(200).json({ success: true, data: user });
  } catch (error) {
    console.error('Error toggling user status:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

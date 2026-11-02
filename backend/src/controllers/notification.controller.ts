import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Get my notifications with filtering and pagination
export const getMyNotifications = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { category, isRead, page = '1', limit = '20' } = req.query;

    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit as string) || 20));
    const skip = (pageNum - 1) * limitNum;

    const where: any = { userId };
    if (category && category !== 'ALL') {
      where.category = category as string;
    }
    if (isRead !== undefined && isRead !== '') {
      where.isRead = isRead === 'true';
    }

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({ where: { userId, isRead: false } })
    ]);

    return res.status(200).json({
      success: true,
      data: notifications,
      unreadCount,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Get unread notification count
export const getUnreadCount = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const count = await prisma.notification.count({
      where: { userId, isRead: false }
    });
    return res.status(200).json({ success: true, count });
  } catch (error) {
    console.error('Error fetching unread notification count:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Mark single notification as read
export const markAsRead = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;

    const notif = await prisma.notification.findUnique({ where: { id: id as string } });
    if (!notif || notif.userId !== userId) {
      return res.status(403).json({ success: false, error: 'Unauthorized to update this notification' });
    }

    const updated = await prisma.notification.update({
      where: { id: id as string },
      data: { isRead: true }
    });

    return res.status(200).json({ success: true, data: updated, message: 'Marked as read' });
  } catch (error) {
    console.error('Error marking notification:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Mark all notifications as read for authenticated user
export const markAllAsRead = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { category } = req.body;

    const where: any = { userId, isRead: false };
    if (category && category !== 'ALL') {
      where.category = category;
    }

    await prisma.notification.updateMany({
      where,
      data: { isRead: true }
    });

    return res.status(200).json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Error marking all notifications:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

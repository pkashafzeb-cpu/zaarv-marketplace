import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Creates a notification for a user.
 * This utility is called from various controllers whenever a key event occurs.
 */
export const createNotification = async (
  userId: string, 
  type: string, 
  message: string,
  options?: {
    category?: string;
    title?: string;
    link?: string;
  }
): Promise<void> => {
  try {
    await prisma.notification.create({
      data: { 
        userId, 
        type, 
        message,
        category: options?.category || 'GENERAL',
        title: options?.title || null,
        link: options?.link || null
      }
    });
  } catch (error) {
    console.error('Failed to create notification:', error);
  }
};

/**
 * Notification type constants to keep them consistent across the codebase.
 */
export const NotificationType = {
  REGISTRATION: 'REGISTRATION',
  ORDER_PLACED: 'ORDER_PLACED',
  ORDER_PAID: 'ORDER_PAID',
  ORDER_SHIPPED: 'ORDER_SHIPPED',
  ORDER_DELIVERED: 'ORDER_DELIVERED',
  CANCELLATION_REQUEST: 'CANCELLATION_REQUEST',
  CANCELLATION_APPROVED: 'CANCELLATION_APPROVED',
  CANCELLATION_REJECTED: 'CANCELLATION_REJECTED',
  RETURN_REQUEST: 'RETURN_REQUEST',
  RETURN_UPDATED: 'RETURN_UPDATED',
  SELLER_VERIFICATION: 'SELLER_VERIFICATION',
  PRODUCT_APPROVAL: 'PRODUCT_APPROVAL',
  DISPUTE_OPENED: 'DISPUTE_OPENED',
  DISPUTE_RESOLVED: 'DISPUTE_RESOLVED',
  MODERATION_ACTION: 'MODERATION_ACTION',
  SUPPORT_UPDATE: 'SUPPORT_UPDATE',
  PAYOUT: 'PAYOUT'
};

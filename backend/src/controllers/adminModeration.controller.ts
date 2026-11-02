import { Request, Response } from 'express';
import { PrismaClient, ProductStatus } from '@prisma/client';
import { createNotification, NotificationType } from '../utils/notification.util';

const prisma = new PrismaClient();

// List all reviews with moderation filters (Admin Only)
export const getAdminReviews = async (req: Request, res: Response) => {
  try {
    const { isModerated, search, page = '1', limit = '20' } = req.query;

    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit as string) || 20));
    const skip = (pageNum - 1) * limitNum;

    const where: any = {};
    if (isModerated !== undefined && isModerated !== '') {
      where.isModerated = isModerated === 'true';
    }
    if (search && (search as string).trim()) {
      const term = (search as string).trim();
      where.OR = [
        { text: { contains: term, mode: 'insensitive' } },
        { product: { title: { contains: term, mode: 'insensitive' } } },
        { user: { email: { contains: term, mode: 'insensitive' } } }
      ];
    }

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
        include: {
          product: { select: { id: true, title: true, images: true, sellerId: true } },
          user: { select: { id: true, email: true, firstName: true, lastName: true } }
        }
      }),
      prisma.review.count({ where })
    ]);

    return res.status(200).json({
      success: true,
      data: reviews,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    });
  } catch (error) {
    console.error('Error fetching admin reviews:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Moderate or unmoderate a review (Admin Only)
export const moderateReview = async (req: Request, res: Response) => {
  try {
    const adminId = req.user!.userId;
    const { reviewId } = req.params;
    const { isModerated, moderationReason } = req.body;

    if (isModerated === undefined) {
      return res.status(400).json({ success: false, error: 'isModerated (boolean) is required' });
    }

    const review = await prisma.review.findUnique({
      where: { id: reviewId as string },
      include: { user: true }
    });

    if (!review) {
      return res.status(404).json({ success: false, error: 'Review not found' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const r = await tx.review.update({
        where: { id: reviewId as string },
        data: {
          isModerated: Boolean(isModerated),
          moderationReason: isModerated ? (moderationReason?.trim() || 'Violates community guidelines') : null
        }
      });

      // Audit log
      await tx.auditLog.create({
        data: {
          adminId,
          action: isModerated ? 'MODERATE_REVIEW_HIDE' : 'MODERATE_REVIEW_RESTORE',
          targetId: reviewId as string,
          details: JSON.stringify({ isModerated, moderationReason })
        }
      });

      return r;
    });

    // Notify user if review was moderated
    if (isModerated) {
      await createNotification(
        review.userId,
        NotificationType.MODERATION_ACTION,
        `Your review on product has been hidden by moderators: ${moderationReason || 'Content policy violation'}.`,
        { category: 'SYSTEM', title: 'Review Moderation' }
      );
    }

    return res.status(200).json({
      success: true,
      data: updated,
      message: `Review ${isModerated ? 'hidden' : 'restored'} successfully`
    });
  } catch (error) {
    console.error('Error moderating review:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// List products for admin moderation review (Admin Only)
export const getAdminProducts = async (req: Request, res: Response) => {
  try {
    const { status, complianceStatus, search, page = '1', limit = '20' } = req.query;

    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit as string) || 20));
    const skip = (pageNum - 1) * limitNum;

    const where: any = {};
    if (status && status !== 'ALL') {
      where.status = status as ProductStatus;
    }
    if (complianceStatus && complianceStatus !== 'ALL') {
      where.complianceStatus = complianceStatus as string;
    }
    if (search && (search as string).trim()) {
      const term = (search as string).trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
        { seller: { email: { contains: term, mode: 'insensitive' } } }
      ];
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limitNum,
        include: {
          seller: { select: { id: true, email: true, store: { select: { name: true } } } },
          category: { select: { name: true } },
          _count: { select: { reviews: true } }
        }
      }),
      prisma.product.count({ where })
    ]);

    return res.status(200).json({
      success: true,
      data: products,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    });
  } catch (error) {
    console.error('Error fetching admin products:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Update product moderation status (Suspend, Reject, Restore)
export const moderateProduct = async (req: Request, res: Response) => {
  try {
    const adminId = req.user!.userId;
    const { productId } = req.params;
    const { status, complianceStatus, reason } = req.body;

    const product = await prisma.product.findUnique({
      where: { id: productId as string },
      include: { seller: true }
    });

    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    const updateData: any = {};
    if (status) updateData.status = status as ProductStatus;
    if (complianceStatus) updateData.complianceStatus = complianceStatus;
    if (reason) updateData.adminModerationNotes = reason.trim();

    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.product.update({
        where: { id: productId as string },
        data: updateData
      });

      await tx.auditLog.create({
        data: {
          adminId,
          action: `MODERATE_PRODUCT_${status || complianceStatus}`,
          targetId: productId as string,
          details: JSON.stringify({ status, complianceStatus, reason })
        }
      });

      return p;
    });

    // Notify seller
    await createNotification(
      product.sellerId,
      NotificationType.MODERATION_ACTION,
      `Moderation update for product "${product.title}": Status changed to ${status || complianceStatus}. ${reason ? `Reason: ${reason}` : ''}`,
      { category: 'SELLER', title: 'Product Moderation Update', link: `/seller/products` }
    );

    return res.status(200).json({
      success: true,
      data: updated,
      message: 'Product moderation status updated'
    });
  } catch (error) {
    console.error('Error moderating product:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// List all stores for admin moderation
export const getAdminStores = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 15;
    const status = req.query.status as string | undefined;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (status) where.status = status;

    const [stores, total] = await Promise.all([
      prisma.store.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          status: true,
          createdAt: true,
          seller: { select: { id: true, email: true } }
        }
      }),
      prisma.store.count({ where })
    ]);

    return res.status(200).json({
      success: true,
      data: {
        stores,
        total,
        page,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching stores for moderation:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Moderate Seller Storefront (Suspend / Restore store)
export const moderateStore = async (req: Request, res: Response) => {
  try {
    const adminId = req.user!.userId;
    const { storeId } = req.params;
    const { status, reason } = req.body; // 'ACTIVE', 'SUSPENDED'

    if (!status || !['ACTIVE', 'SUSPENDED', 'VACATION'].includes(status)) {
      return res.status(400).json({ success: false, error: "Valid status required: 'ACTIVE', 'SUSPENDED', or 'VACATION'" });
    }

    const store = await prisma.store.findUnique({
      where: { id: storeId as string },
      include: { seller: true }
    });

    if (!store) {
      return res.status(404).json({ success: false, error: 'Store not found' });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const s = await tx.store.update({
        where: { id: storeId as string },
        data: { status }
      });

      await tx.auditLog.create({
        data: {
          adminId,
          action: `MODERATE_STORE_${status}`,
          targetId: storeId as string,
          details: JSON.stringify({ status, reason })
        }
      });

      return s;
    });

    // Notify seller
    await createNotification(
      store.sellerId,
      NotificationType.MODERATION_ACTION,
      `Your storefront "${store.name}" status has been set to ${status} by marketplace administration. ${reason ? `Note: ${reason}` : ''}`,
      { category: 'SELLER', title: 'Store Status Update', link: `/seller` }
    );

    return res.status(200).json({
      success: true,
      data: updated,
      message: `Store status updated to ${status}`
    });
  } catch (error) {
    console.error('Error moderating store:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

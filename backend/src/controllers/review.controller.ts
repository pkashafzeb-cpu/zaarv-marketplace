import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Customer submits a review (verified purchase only)
export const createReview = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { productId, rating, text, photoUrl } = req.body;

    if (!productId || !rating || typeof rating !== 'number' || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, error: 'productId and rating (1-5) are required' });
    }

    // Verify the customer actually purchased this product in a completed or paid order
    const purchase = await prisma.orderItem.findFirst({
      where: {
        productId,
        sellerOrder: {
          masterOrder: { customerId: userId }
        }
      }
    });

    if (!purchase) {
      return res.status(403).json({ success: false, error: 'You can only review products you have purchased' });
    }

    // Check if customer already reviewed this product
    const existing = await prisma.review.findUnique({
      where: {
        productId_userId: {
          productId,
          userId
        }
      }
    });

    if (existing) {
      return res.status(400).json({ success: false, error: 'You have already reviewed this product. You can edit your existing review.' });
    }

    const review = await prisma.review.create({
      data: {
        productId,
        userId,
        rating: Math.round(rating),
        text: text ? text.trim() : null,
        photoUrl: photoUrl || null
      },
      include: {
        user: { select: { firstName: true, lastName: true } }
      }
    });

    return res.status(201).json({ success: true, data: review, message: 'Review submitted successfully' });
  } catch (error) {
    console.error('Error creating review:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Customer edits their own review
export const updateReview = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { reviewId } = req.params;
    const { rating, text, photoUrl } = req.body;

    const review = await prisma.review.findUnique({
      where: { id: reviewId as string }
    });

    if (!review) {
      return res.status(404).json({ success: false, error: 'Review not found' });
    }

    if (review.userId !== userId) {
      return res.status(403).json({ success: false, error: 'Unauthorized: You can only edit your own reviews' });
    }

    if (review.isModerated) {
      return res.status(400).json({ success: false, error: 'This review has been moderated and cannot be edited.' });
    }

    const updateData: any = {};
    if (rating !== undefined) {
      if (typeof rating !== 'number' || rating < 1 || rating > 5) {
        return res.status(400).json({ success: false, error: 'Rating must be an integer between 1 and 5' });
      }
      updateData.rating = Math.round(rating);
    }
    if (text !== undefined) updateData.text = text ? text.trim() : null;
    if (photoUrl !== undefined) updateData.photoUrl = photoUrl;

    const updated = await prisma.review.update({
      where: { id: reviewId as string },
      data: updateData,
      include: {
        user: { select: { firstName: true, lastName: true } }
      }
    });

    return res.status(200).json({ success: true, data: updated, message: 'Review updated successfully' });
  } catch (error) {
    console.error('Error updating review:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Customer deletes their own review
export const deleteReview = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const role = req.user!.role;
    const { reviewId } = req.params;

    const review = await prisma.review.findUnique({
      where: { id: reviewId as string }
    });

    if (!review) {
      return res.status(404).json({ success: false, error: 'Review not found' });
    }

    if (role !== 'ADMIN' && review.userId !== userId) {
      return res.status(403).json({ success: false, error: 'Unauthorized to delete this review' });
    }

    await prisma.review.delete({
      where: { id: reviewId as string }
    });

    return res.status(200).json({ success: true, message: 'Review deleted successfully' });
  } catch (error) {
    console.error('Error deleting review:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Helpful vote on review
export const markReviewHelpful = async (req: Request, res: Response) => {
  try {
    const { reviewId } = req.params;

    const review = await prisma.review.findUnique({
      where: { id: reviewId as string }
    });

    if (!review) {
      return res.status(404).json({ success: false, error: 'Review not found' });
    }

    const updated = await prisma.review.update({
      where: { id: reviewId as string },
      data: { helpfulCount: { increment: 1 } }
    });

    return res.status(200).json({ success: true, helpfulCount: updated.helpfulCount });
  } catch (error) {
    console.error('Error marking review helpful:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Get reviews for a product with sorting & stats (Public)
export const getProductReviews = async (req: Request, res: Response) => {
  try {
    const { productId } = req.params;
    const { sortBy = 'newest', page = '1', limit = '10' } = req.query;

    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.max(1, Math.min(50, parseInt(limit as string) || 10));
    const skip = (pageNum - 1) * limitNum;

    let orderBy: any = { createdAt: 'desc' };
    if (sortBy === 'highest_rated') orderBy = { rating: 'desc' };
    if (sortBy === 'lowest_rated') orderBy = { rating: 'asc' };
    if (sortBy === 'most_helpful') orderBy = { helpfulCount: 'desc' };

    const where: any = {
      productId: productId as string,
      isModerated: false
    };

    const [reviews, total, aggregate] = await Promise.all([
      prisma.review.findMany({
        where,
        orderBy,
        skip,
        take: limitNum,
        include: {
          user: { select: { firstName: true } }
        }
      }),
      prisma.review.count({ where }),
      prisma.review.aggregate({
        where,
        _avg: { rating: true },
        _count: { rating: true }
      })
    ]);

    const averageRating = aggregate._avg.rating ? Number(aggregate._avg.rating.toFixed(1)) : 0;
    const totalReviews = aggregate._count.rating || 0;

    return res.status(200).json({
      success: true,
      data: reviews,
      summary: {
        averageRating,
        totalReviews
      },
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    });
  } catch (error) {
    console.error('Error fetching product reviews:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Check if customer is eligible to review product
export const checkReviewEligibility = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { productId } = req.params;

    const [purchase, existingReview] = await Promise.all([
      prisma.orderItem.findFirst({
        where: {
          productId: productId as string,
          sellerOrder: {
            masterOrder: { customerId: userId }
          }
        }
      }),
      prisma.review.findUnique({
        where: {
          productId_userId: {
            productId: productId as string,
            userId
          }
        }
      })
    ]);

    return res.status(200).json({
      success: true,
      canReview: !!purchase && !existingReview,
      hasPurchased: !!purchase,
      hasReviewed: !!existingReview,
      existingReview
    });
  } catch (error) {
    console.error('Error checking review eligibility:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

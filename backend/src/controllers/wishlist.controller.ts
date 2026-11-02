import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Get customer's wishlist items
export const getWishlist = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;

    const items = await prisma.wishlistItem.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        product: {
          select: {
            id: true,
            title: true,
            description: true,
            priceCents: true,
            originalPriceCents: true,
            stock: true,
            status: true,
            images: true,
            seller: {
              select: {
                id: true,
                store: { select: { name: true } }
              }
            },
            category: { select: { id: true, name: true } }
          }
        }
      }
    });

    return res.status(200).json({
      success: true,
      data: items
    });
  } catch (error) {
    console.error('Error fetching wishlist:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Add product to wishlist
export const addToWishlist = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { productId } = req.body;

    if (!productId) {
      return res.status(400).json({ success: false, error: 'Product ID is required' });
    }

    // Verify product exists
    const product = await prisma.product.findUnique({
      where: { id: productId }
    });

    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    // Upsert or check duplicate
    const existing = await prisma.wishlistItem.findUnique({
      where: {
        userId_productId: {
          userId,
          productId
        }
      }
    });

    if (existing) {
      return res.status(200).json({
        success: true,
        data: existing,
        message: 'Product is already in your wishlist'
      });
    }

    const item = await prisma.wishlistItem.create({
      data: {
        userId,
        productId
      },
      include: {
        product: {
          select: {
            id: true,
            title: true,
            priceCents: true,
            stock: true,
            images: true
          }
        }
      }
    });

    return res.status(201).json({
      success: true,
      data: item,
      message: 'Added to wishlist'
    });
  } catch (error) {
    console.error('Error adding to wishlist:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Remove product from wishlist
export const removeFromWishlist = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { productId } = req.params;

    if (!productId) {
      return res.status(400).json({ success: false, error: 'Product ID is required' });
    }

    const existing = await prisma.wishlistItem.findFirst({
      where: {
        userId,
        productId: productId as string
      }
    });

    if (!existing) {
      return res.status(404).json({ success: false, error: 'Product not in your wishlist' });
    }

    await prisma.wishlistItem.delete({
      where: { id: existing.id }
    });

    return res.status(200).json({
      success: true,
      message: 'Product removed from wishlist'
    });
  } catch (error) {
    console.error('Error removing from wishlist:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Check if specific products are in user's wishlist
export const checkWishlistStatus = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { productId } = req.params;

    const existing = await prisma.wishlistItem.findUnique({
      where: {
        userId_productId: {
          userId,
          productId: productId as string
        }
      }
    });

    return res.status(200).json({
      success: true,
      inWishlist: !!existing
    });
  } catch (error) {
    console.error('Error checking wishlist status:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

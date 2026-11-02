import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Get or create the customer's cart
const getOrCreateCart = async (customerId: string) => {
  let cart = await prisma.cart.findUnique({
    where: { customerId },
    include: {
      items: {
        include: {
          product: {
            select: { id: true, title: true, priceCents: true, stock: true, sellerId: true, status: true }
          }
        }
      }
    }
  });

  if (!cart) {
    cart = await prisma.cart.create({
      data: { customerId },
      include: {
        items: {
          include: {
            product: {
              select: { id: true, title: true, priceCents: true, stock: true, sellerId: true, status: true }
            }
          }
        }
      }
    });
  }

  return cart;
};

// View cart
export const getCart = async (req: Request, res: Response) => {
  try {
    const customerId = req.user!.userId;
    const cart = await getOrCreateCart(customerId);
    return res.status(200).json({ success: true, data: cart });
  } catch (error) {
    console.error('Error getting cart:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Add item to cart
export const addToCart = async (req: Request, res: Response) => {
  try {
    const customerId = req.user!.userId;
    const { productId, quantity } = req.body;

    if (!productId || !quantity || quantity < 1) {
      return res.status(400).json({ success: false, error: 'productId and quantity (>= 1) are required' });
    }

    // Validate product exists and is published
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product || product.status !== 'PUBLISHED') {
      return res.status(404).json({ success: false, error: 'Product not found or not available' });
    }

    // Check stock
    if (product.stock < quantity) {
      return res.status(400).json({ success: false, error: 'Insufficient stock' });
    }

    const cart = await getOrCreateCart(customerId);

    // Check if item already in cart
    const existingItem = cart.items.find(item => item.productId === productId);

    if (existingItem) {
      const newQty = existingItem.quantity + quantity;
      if (newQty > product.stock) {
        return res.status(400).json({ success: false, error: 'Total quantity exceeds available stock' });
      }
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newQty }
      });
    } else {
      await prisma.cartItem.create({
        data: { cartId: cart.id, productId, quantity }
      });
    }

    const updatedCart = await getOrCreateCart(customerId);
    return res.status(200).json({ success: true, data: updatedCart });
  } catch (error) {
    console.error('Error adding to cart:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Update cart item quantity
export const updateCartItem = async (req: Request, res: Response) => {
  try {
    const customerId = req.user!.userId;
    const { itemId } = req.params;
    const { quantity } = req.body;

    if (!quantity || quantity < 1) {
      return res.status(400).json({ success: false, error: 'quantity (>= 1) is required' });
    }

    // Ownership check: ensure this cart item belongs to the customer
    const cartItem = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: true, product: true }
    });

    if (!cartItem || cartItem.cart.customerId !== customerId) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    // Stock check
    if (quantity > cartItem.product.stock) {
      return res.status(400).json({ success: false, error: 'Quantity exceeds available stock' });
    }

    await prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity }
    });

    const updatedCart = await getOrCreateCart(customerId);
    return res.status(200).json({ success: true, data: updatedCart });
  } catch (error) {
    console.error('Error updating cart item:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Remove item from cart
export const removeFromCart = async (req: Request, res: Response) => {
  try {
    const customerId = req.user!.userId;
    const { itemId } = req.params;

    const cartItem = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: true }
    });

    if (!cartItem || cartItem.cart.customerId !== customerId) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    await prisma.cartItem.delete({ where: { id: itemId } });

    const updatedCart = await getOrCreateCart(customerId);
    return res.status(200).json({ success: true, data: updatedCart });
  } catch (error) {
    console.error('Error removing from cart:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

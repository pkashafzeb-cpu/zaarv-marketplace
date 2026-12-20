import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { PaymentFactory } from '../modules/payment/PaymentFactory';
import { BasicTaxProvider } from '../modules/tax/providers/BasicTaxProvider';
import { ManualShippingProvider } from '../modules/shipping/providers/ManualShippingProvider';

const prisma = new PrismaClient();
const paymentProvider = PaymentFactory.getActiveProvider();
const taxProvider = new BasicTaxProvider();
const shippingProvider = new ManualShippingProvider();

// Shared authoritative quote calculation used by both /checkout/quote and /checkout
async function calculateOrderQuote(cartItems: any[], address: { zipCode?: string; country?: string }) {
  let subtotalCents = 0;
  const sellerItemsMap: Record<string, any[]> = {};

  for (const item of cartItems) {
    const unitPriceCents = item.product.priceCents;
    subtotalCents += unitPriceCents * item.quantity;
    const sellerId = item.product.sellerId;
    if (!sellerItemsMap[sellerId]) {
      sellerItemsMap[sellerId] = [];
    }
    sellerItemsMap[sellerId].push(item);
  }

  let totalShippingCents = 0;
  for (const [sellerId, items] of Object.entries(sellerItemsMap)) {
    let profile = items.find(i => i.product.shippingProfile)?.product.shippingProfile;
    if (!profile) {
      profile = await prisma.shippingProfile.findFirst({
        where: { sellerId, isDefault: true }
      });
    }

    if (profile) {
      if (!profile.freeShipping) {
        totalShippingCents += profile.domesticCostCents;
      }
    } else {
      const fallbackEstimate = await shippingProvider.estimateShipping({
        originZip: '00000', originCountry: 'PK',
        destinationZip: address?.zipCode || '00000',
        destinationCountry: address?.country || 'US',
        weight: 0
      });
      totalShippingCents += fallbackEstimate.costCents;
    }
  }
  const shippingCents = totalShippingCents;

  const taxEstimate = await taxProvider.estimateTaxes({
    subtotalCents,
    shippingCents,
    destinationCountry: address?.country || 'US',
    destinationZip: address?.zipCode || '00000'
  });
  const taxCents = taxEstimate.totalTaxCents;
  const discountCents = 0;
  const totalAmountCents = subtotalCents + shippingCents + taxCents - discountCents;

  return {
    subtotalCents,
    shippingCents,
    taxCents,
    discountCents,
    totalAmountCents,
    sellerItemsMap
  };
}

export const getCheckoutQuote = async (req: Request, res: Response) => {
  try {
    const customerId = req.user!.userId;
    const { shippingAddress } = req.body;

    const cart = await prisma.cart.findUnique({
      where: { customerId },
      include: {
        items: {
          include: {
            product: {
              include: { shippingProfile: true }
            }
          }
        }
      }
    });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, error: 'Cart is empty' });
    }

    const quote = await calculateOrderQuote(cart.items, shippingAddress || { country: 'US', zipCode: '00000' });

    return res.status(200).json({
      success: true,
      data: {
        currency: 'USD',
        subtotalCents: quote.subtotalCents,
        shippingCents: quote.shippingCents,
        taxCents: quote.taxCents,
        discountCents: quote.discountCents,
        totalAmountCents: quote.totalAmountCents
      }
    });
  } catch (error) {
    console.error('Error calculating checkout quote:', error);
    return res.status(500).json({ success: false, error: error?.message || 'Internal server error' });
  }
};

export const checkout = async (req: Request, res: Response) => {
  try {
    const customerId = req.user!.userId;
    const { shippingAddress, idempotencyKey, paymentMethod } = req.body;
    const selectedMethod = paymentMethod === 'COD' ? 'COD' : 'CARD';

    // ====== IDEMPOTENCY CHECK ======
    // Guardrail: Prevent duplicate orders from double-clicks or retried requests
    if (idempotencyKey) {
      const existingOrder = await prisma.masterOrder.findUnique({ where: { idempotencyKey } });
      if (existingOrder) {
        return res.status(200).json({ success: true, data: existingOrder, message: 'Order already exists for this request' });
      }
    }

    // ====== 1. VALIDATE CART ======
    const cart = await prisma.cart.findUnique({
      where: { customerId },
      include: {
        items: {
          include: {
            product: { 
              include: { 
                seller: true,
                shippingProfile: true
              } 
            }
          }
        }
      }
    });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, error: 'Cart is empty' });
    }

    // ====== 2. VALIDATE ADDRESS ======
    if (!shippingAddress || !shippingAddress.zipCode || !shippingAddress.country) {
      return res.status(400).json({ success: false, error: 'Valid shipping address is required' });
    }
    if (shippingAddress.country === 'US' && !/^\d{5}(-\d{4})?$/.test(String(shippingAddress.zipCode).trim())) {
      return res.status(400).json({ success: false, error: 'Please enter a valid US ZIP code (5 digits or ZIP+4).' });
    }
    const address = shippingAddress;

    // ====== 3. BACKEND RECALCULATES EVERYTHING ======
    // Guardrail: NEVER trust frontend prices. Recalculate from DB.
    let subtotalCents = 0;
    const sellerItemsMap: Record<string, typeof cart.items> = {};

    for (const item of cart.items) {
      // Validate product is still published
      if (item.product.status !== 'PUBLISHED') {
        return res.status(400).json({ success: false, error: `Product "${item.product.title}" is no longer available` });
      }
      // Validate stock (preliminary check — real lock happens inside the transaction)
      if (item.product.stock < item.quantity) {
        return res.status(400).json({ success: false, error: `Insufficient stock for "${item.product.title}"` });
      }

      subtotalCents += item.product.priceCents * item.quantity;

      // Group items by seller for splitting
      const sellerId = item.product.sellerId;
      if (!sellerItemsMap[sellerId]) sellerItemsMap[sellerId] = [];
      sellerItemsMap[sellerId].push(item);
    }

    // ====== 4. ESTIMATE SHIPPING & TAX ======
    // Calculate shipping from seller shipping profiles (Task 3.2: Connect shipping profiles to checkout)
    let totalShippingCents = 0;
    for (const [sellerId, items] of Object.entries(sellerItemsMap)) {
      // Find shipping profile from first item with profile, or seller's default profile
      let profile = items.find(i => i.product.shippingProfile)?.product.shippingProfile;
      if (!profile) {
        profile = await prisma.shippingProfile.findFirst({
          where: { sellerId, isDefault: true }
        });
      }

      if (profile) {
        if (!profile.freeShipping) {
          totalShippingCents += profile.domesticCostCents;
        }
      } else {
        const fallbackEstimate = await shippingProvider.estimateShipping({
          originZip: '00000', originCountry: 'PK',
          destinationZip: address.zipCode, destinationCountry: address.country,
          weight: 0
        });
        totalShippingCents += fallbackEstimate.costCents;
      }
    }
    const shippingCents = totalShippingCents;

    const taxEstimate = await taxProvider.estimateTaxes({
      subtotalCents, shippingCents,
      destinationCountry: address.country,
      destinationZip: address.zipCode
    });
    const taxCents = taxEstimate.totalTaxCents;

    const totalAmountCents = subtotalCents + shippingCents + taxCents;

    // ====== 5. FETCH COMMISSION FROM DB (never hardcoded) ======
    const settings = await prisma.adminSettings.findFirst();
    const commissionRate = settings?.platformCommissionRate ?? 0.05;
    const perOrderCharge = settings?.perOrderChargeCents ?? 0;

    // ====== 6. CREATE PAYMENT SESSION ======
    let paymentSession = { sessionId: 'COD_PAYMENT_PENDING', checkoutUrl: null as string | null, clientSecret: null as string | null };
    if (selectedMethod === 'CARD') {
      try {
        const externalSession = await paymentProvider.createPaymentSession({
          orderId: idempotencyKey || `order_${Date.now()}`,
          amountInCents: totalAmountCents,
          currency: 'USD',
          customerEmail: ''
        });
        paymentSession = {
          sessionId: externalSession.sessionId,
          checkoutUrl: externalSession.checkoutUrl,
          clientSecret: externalSession.clientSecret || null
        };
      } catch (payErr: any) {
        console.error('Payment session error:', payErr);
        return res.status(400).json({
          success: false,
          error: payErr?.message || 'Payment provider failed to initialize checkout'
        });
      }
    }

    // ====== 7. ATOMIC TRANSACTION: Create Orders + Decrement Stock ======
    // Guardrail: All-or-nothing. Prevents partial writes and overselling via row locks.
    const result = await prisma.$transaction(async (tx) => {
      // Create Master Order (Status: PENDING_PAYMENT — not paid yet!)
      const masterOrder = await tx.masterOrder.create({
        data: {
          customerId,
          totalAmountCents,
          taxAmountCents: taxCents,
          shippingAmountCents: shippingCents,
          paymentStatus: 'PENDING_PAYMENT',
          paymentMethod: selectedMethod,
          paymentProviderRef: paymentSession.sessionId,
          idempotencyKey
        }
      });

      // Notify customer of order placement
      await tx.notification.create({
        data: {
          userId: customerId,
          type: 'ORDER',
          category: 'ORDER',
          title: 'Order Placed',
          message: `Your order #${masterOrder.id.slice(0, 8).toUpperCase()} ($${(totalAmountCents / 100).toFixed(2)}) has been placed.`,
          link: `/profile/orders`
        }
      });

      // Create Seller Orders + Order Items + Decrement Stock
      for (const [sellerId, items] of Object.entries(sellerItemsMap)) {
        let sellerSubtotal = 0;
        for (const item of items) {
          sellerSubtotal += item.product.priceCents * item.quantity;
        }
        const commissionCents = Math.round(sellerSubtotal * commissionRate) + perOrderCharge;

        const sellerOrder = await tx.sellerOrder.create({
          data: {
            masterOrderId: masterOrder.id,
            sellerId,
            subtotalCents: sellerSubtotal,
            commissionCents,
            status: 'PENDING_PAYMENT'
          }
        });

        // Notify seller of new incoming order
        await tx.notification.create({
          data: {
            userId: sellerId,
            type: 'ORDER',
            category: 'ORDER',
            title: 'New Order Received',
            message: `New order #${masterOrder.id.slice(0, 8).toUpperCase()} ($${(sellerSubtotal / 100).toFixed(2)}) is awaiting fulfillment.`,
            link: `/seller/orders?search=${masterOrder.id}`
          }
        });

        for (const item of items) {
          // Create order item with price & variant snapshot
          await tx.orderItem.create({
            data: {
              sellerOrderId: sellerOrder.id,
              productId: item.productId,
              variantId: item.variantId || null,
              variantSku: item.variantSku || null,
              variantLabel: item.variantLabel || null,
              quantity: item.quantity,
              priceAtPurchase: item.variantPriceCents ?? item.product.priceCents
            }
          });

          // Decrement stock with row lock to prevent overselling
          const updated = await tx.product.updateMany({
            where: { id: item.productId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } }
          });

          if (updated.count === 0) {
            throw new Error(`Oversell prevented: insufficient stock for "${item.product.title}"`);
          }
        }
      }

      // Clear the cart after successful order creation
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      return masterOrder;
    });

    // Retrieve master order with seller orders for confirmation display
    const masterOrderWithDetails = await prisma.masterOrder.findUnique({
      where: { id: result.id },
      include: {
        sellerOrders: {
          include: {
            seller: { select: { store: { select: { name: true } } } },
            orderItems: {
              include: { product: { select: { id: true, title: true } } }
            }
          }
        }
      }
    });

    return res.status(201).json({
      success: true,
      data: {
        masterOrder: masterOrderWithDetails,
        paymentSession: {
          sessionId: paymentSession.sessionId,
          checkoutUrl: paymentSession.checkoutUrl,
          clientSecret: paymentSession.clientSecret
        }
      }
    });
  } catch (error: any) {
    console.error('Checkout error:', error);
    if (error.message?.startsWith('Oversell prevented')) {
      return res.status(409).json({ success: false, error: error.message });
    }
    return res.status(500).json({ success: false, error: error?.message || 'Internal server error' });
  }
};

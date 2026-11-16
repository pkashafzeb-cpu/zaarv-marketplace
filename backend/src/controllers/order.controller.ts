import { Request, Response } from 'express';
import { PrismaClient, OrderStatus } from '@prisma/client';
import { logAdminAction } from '../utils/audit.util';

const prisma = new PrismaClient();

// Allowed Fulfillment Status Transitions for Sellers/Admin
// Flow: PENDING_PAYMENT -> PAID -> PROCESSING -> SHIPPED -> DELIVERED
// Or CANCELLED from non-terminal states
const ALLOWED_SELLER_STATUS_TRANSITIONS: Record<string, string[]> = {
  PAID: ['PROCESSING', 'CANCELLED'],
  PENDING_PAYMENT: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: []
};

// ==========================================
// 1. ORDER FULFILLMENT & PROGRESS
// ==========================================

// Customer views their order history
export const getMyOrders = async (req: Request, res: Response) => {
  try {
    const customerId = req.user!.userId;
    const orders = await prisma.masterOrder.findMany({
      where: { customerId },
      include: {
        sellerOrders: {
          include: {
            seller: { select: { id: true, email: true, store: { select: { name: true } } } },
            orderItems: {
              include: { 
                product: { 
                  select: { 
                    id: true, 
                    title: true, 
                    images: true, 
                    returnProfileId: true,
                    returnProfile: true 
                  } 
                } 
              }
            },
            shipments: {
              include: { trackingUpdates: { orderBy: { timestamp: 'desc' } } }
            },
            statusHistory: { orderBy: { createdAt: 'desc' } },
            cancellationRequests: { orderBy: { createdAt: 'desc' } },
            returnRequests: { 
              include: { history: { orderBy: { createdAt: 'desc' } } },
              orderBy: { createdAt: 'desc' } 
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    return res.status(200).json({ success: true, data: orders });
  } catch (error) {
    console.error('Error fetching customer orders:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Customer views a single order detail (with strict ownership check)
export const getOrderDetail = async (req: Request, res: Response) => {
  try {
    const customerId = req.user!.userId;
    const { id } = req.params;

    const order = await prisma.masterOrder.findUnique({
      where: { id: id as string },
      include: {
        sellerOrders: {
          include: {
            seller: { select: { id: true, email: true, store: { select: { name: true } } } },
            orderItems: {
              include: { 
                product: { 
                  select: { 
                    id: true, 
                    title: true, 
                    images: true, 
                    returnProfileId: true,
                    returnProfile: true 
                  } 
                } 
              }
            },
            shipments: {
              include: { trackingUpdates: { orderBy: { timestamp: 'desc' } } }
            },
            statusHistory: { orderBy: { createdAt: 'desc' } },
            cancellationRequests: { orderBy: { createdAt: 'desc' } },
            returnRequests: { 
              include: { history: { orderBy: { createdAt: 'desc' } } },
              orderBy: { createdAt: 'desc' } 
            }
          }
        }
      }
    });

    if (!order || order.customerId !== customerId) {
      return res.status(403).json({ success: false, error: 'Unauthorized to view this order' });
    }

    return res.status(200).json({ success: true, data: order });
  } catch (error) {
    console.error('Error fetching order detail:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Seller views their orders (isolated to their own sellerId)
export const getSellerOrders = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const { status, page = '1', limit = '20' } = req.query;

    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit as string) || 20));
    const skip = (pageNum - 1) * limitNum;

    const where: any = { sellerId };
    if (status && status !== 'ALL') {
      where.status = status as OrderStatus;
    }

    const [orders, total] = await Promise.all([
      prisma.sellerOrder.findMany({
        where,
        include: {
          masterOrder: {
            select: {
              id: true,
              totalAmountCents: true,
              shippingAmountCents: true,
              paymentStatus: true,
              paymentMethod: true,
              createdAt: true,
              customer: {
                select: {
                  firstName: true,
                  lastName: true,
                  email: true
                }
              }
            }
          },
          orderItems: {
            include: { product: { select: { id: true, title: true, images: true, returnProfile: true } } }
          },
          shipments: {
            include: { trackingUpdates: { orderBy: { timestamp: 'desc' } } }
          },
          statusHistory: { orderBy: { createdAt: 'desc' } },
          cancellationRequests: { orderBy: { createdAt: 'desc' } },
          returnRequests: { 
            include: { history: { orderBy: { createdAt: 'desc' } } },
            orderBy: { createdAt: 'desc' } 
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum
      }),
      prisma.sellerOrder.count({ where })
    ]);

    // Mask customer email for seller privacy
    const sanitizedOrders = orders.map(o => {
      const cust = o.masterOrder?.customer;
      let maskedEmail = '';
      if (cust?.email) {
        const parts = cust.email.split('@');
        maskedEmail = `${parts[0].slice(0, 2)}***@${parts[1] || ''}`;
      }
      return {
        ...o,
        masterOrder: {
          ...o.masterOrder,
          customer: {
            firstName: cust?.firstName || 'Customer',
            lastName: cust?.lastName ? cust.lastName[0] + '.' : '',
            maskedEmail
          }
        }
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        orders: sanitizedOrders,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum) || 1
        }
      }
    });
  } catch (error) {
    console.error('Error fetching seller orders:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Seller or Admin updates fulfillment status of a SellerOrder
export const updateFulfillmentStatus = async (req: Request, res: Response) => {
  try {
    const { sellerOrderId } = req.params;
    const { status, notes } = req.body;
    const userId = req.user!.userId;
    const role = req.user!.role;

    if (!status) {
      return res.status(400).json({ success: false, error: 'Status is required' });
    }

    const sellerOrder = await prisma.sellerOrder.findUnique({
      where: { id: sellerOrderId as string },
      include: { masterOrder: true, orderItems: true }
    });

    if (!sellerOrder) {
      return res.status(404).json({ success: false, error: 'Seller order not found' });
    }

    // Authorization: seller can only update their own order; admin can update any
    if (role === 'SELLER' && sellerOrder.sellerId !== userId) {
      return res.status(403).json({ success: false, error: 'Unauthorized to update this order' });
    }

    // State transition validation
    const currentStatus = sellerOrder.status;
    const allowed = ALLOWED_SELLER_STATUS_TRANSITIONS[currentStatus] || [];
    if (role !== 'ADMIN' && !allowed.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Cannot transition order status from '${currentStatus}' to '${status}'. Allowed: ${allowed.join(', ') || 'None'}`
      });
    }

    // Execute atomic update with audit history
    const updated = await prisma.$transaction(async (tx) => {
      const so = await tx.sellerOrder.update({
        where: { id: sellerOrderId as string },
        data: { status: status as OrderStatus }
      });

      // Record status transition history
      await tx.orderStatusHistory.create({
        data: {
          sellerOrderId: sellerOrderId as string,
          fromStatus: currentStatus,
          toStatus: status,
          changedByRole: role,
          changedById: userId,
          notes: notes || null
        }
      });

      // If all seller orders are delivered, update master order
      if (status === 'DELIVERED') {
        const allSellerOrders = await tx.sellerOrder.findMany({
          where: { masterOrderId: sellerOrder.masterOrderId }
        });
        const allDelivered = allSellerOrders.every(o => o.status === 'DELIVERED');
        if (allDelivered) {
          await tx.masterOrder.update({
            where: { id: sellerOrder.masterOrderId },
            data: { paymentStatus: 'DELIVERED' }
          });
        }
      }

      return so;
    });

    if (role === 'ADMIN') {
      await logAdminAction(userId, `UPDATE_ORDER_STATUS_${status}`, sellerOrderId as string, {
        fromStatus: currentStatus,
        toStatus: status,
        notes
      });
    }

    return res.status(200).json({
      success: true,
      data: updated,
      message: `Fulfillment status updated to ${status}`
    });
  } catch (error) {
    console.error('Error updating fulfillment status:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// ==========================================
// 2. SHIPPING & TRACKING MANAGEMENT
// ==========================================

// Seller creates shipment with tracking details
export const addTracking = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const role = req.user!.role;
    const { 
      sellerOrderId, 
      carrier, 
      trackingNumber, 
      estimatedDeliveryDate, 
      shipmentNotes 
    } = req.body;

    if (!carrier || !trackingNumber) {
      return res.status(400).json({ success: false, error: 'Carrier and tracking number are required' });
    }

    const sellerOrder = await prisma.sellerOrder.findUnique({
      where: { id: sellerOrderId },
      include: { masterOrder: true }
    });

    if (!sellerOrder) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }

    if (role === 'SELLER' && sellerOrder.sellerId !== sellerId) {
      return res.status(403).json({ success: false, error: 'Unauthorized to add tracking to this order' });
    }

    // Atomic transaction: create shipment, add initial tracking milestone, and advance order to SHIPPED
    const shipment = await prisma.$transaction(async (tx) => {
      const s = await tx.shipment.create({
        data: {
          sellerOrderId,
          carrier: carrier.trim(),
          trackingNumber: trackingNumber.trim(),
          status: 'Shipped',
          shipmentDate: new Date(),
          estimatedDeliveryDate: estimatedDeliveryDate ? new Date(estimatedDeliveryDate) : null,
          shipmentNotes: shipmentNotes?.trim() || null,
          trackingUpdates: {
            create: {
              status: 'Shipped',
              description: `Package handed over to ${carrier.trim()} (Tracking #${trackingNumber.trim()})`
            }
          }
        },
        include: { trackingUpdates: true }
      });

      // Update seller order status to SHIPPED if not already terminal
      if (!['SHIPPED', 'DELIVERED', 'CANCELLED'].includes(sellerOrder.status)) {
        await tx.sellerOrder.update({
          where: { id: sellerOrderId },
          data: { status: 'SHIPPED' }
        });

        await tx.orderStatusHistory.create({
          data: {
            sellerOrderId,
            fromStatus: sellerOrder.status,
            toStatus: 'SHIPPED',
            changedByRole: role,
            changedById: sellerId,
            notes: `Shipment created via ${carrier.trim()} with tracking #${trackingNumber.trim()}`
          }
        });
      }

      return s;
    });

    return res.status(201).json({ success: true, data: shipment, message: 'Shipment created and tracking added' });
  } catch (error) {
    console.error('Error adding tracking:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Seller or Admin appends a tracking milestone / status update
export const addTrackingMilestone = async (req: Request, res: Response) => {
  try {
    const { shipmentId } = req.params;
    const { status, location, description } = req.body;
    const userId = req.user!.userId;
    const role = req.user!.role;

    if (!status) {
      return res.status(400).json({ success: false, error: 'Tracking status milestone is required' });
    }

    const shipment = await prisma.shipment.findUnique({
      where: { id: shipmentId as string },
      include: { sellerOrder: true }
    });

    if (!shipment) {
      return res.status(404).json({ success: false, error: 'Shipment not found' });
    }

    if (role === 'SELLER' && shipment.sellerOrder.sellerId !== userId) {
      return res.status(403).json({ success: false, error: 'Unauthorized to update this shipment' });
    }

    const isDelivered = status.toLowerCase().includes('delivered');

    const update = await prisma.$transaction(async (tx) => {
      // Create new historical milestone entry (never overwrite history!)
      const milestone = await tx.trackingUpdate.create({
        data: {
          shipmentId: shipmentId as string,
          status: status.trim(),
          location: location?.trim() || null,
          description: description?.trim() || null
        }
      });

      // Update current status on shipment
      const shipmentData: any = {
        status: status.trim()
      };
      if (isDelivered) {
        shipmentData.actualDeliveryDate = new Date();
      }

      await tx.shipment.update({
        where: { id: shipmentId as string },
        data: shipmentData
      });

      // If milestone is delivered, advance order to DELIVERED
      if (isDelivered && shipment.sellerOrder.status !== 'DELIVERED') {
        await tx.sellerOrder.update({
          where: { id: shipment.sellerOrderId },
          data: { status: 'DELIVERED' }
        });

        await tx.orderStatusHistory.create({
          data: {
            sellerOrderId: shipment.sellerOrderId,
            fromStatus: shipment.sellerOrder.status,
            toStatus: 'DELIVERED',
            changedByRole: role,
            changedById: userId,
            notes: `Delivery milestone reached: ${status}`
          }
        });

        // Check if all seller orders in this master order are now delivered
        const allSellerOrders = await tx.sellerOrder.findMany({
          where: { masterOrderId: shipment.sellerOrder.masterOrderId }
        });
        if (allSellerOrders.every(o => o.status === 'DELIVERED')) {
          await tx.masterOrder.update({
            where: { id: shipment.sellerOrder.masterOrderId },
            data: { paymentStatus: 'DELIVERED' }
          });
        }
      }

      return milestone;
    });

    return res.status(200).json({ success: true, data: update, message: 'Tracking milestone recorded' });
  } catch (error) {
    console.error('Error adding tracking milestone:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Legacy tracking update wrapper (backwards compatible)
export const updateTrackingStatus = async (req: Request, res: Response) => {
  return addTrackingMilestone(req, res);
};

// ==========================================
// 3. ORDER CANCELLATION WORKFLOW
// ==========================================

// Customer requests or initiates cancellation of a SellerOrder
export const requestCancellation = async (req: Request, res: Response) => {
  try {
    const customerId = req.user!.userId;
    const { sellerOrderId, reason, notes } = req.body;

    if (!sellerOrderId || !reason) {
      return res.status(400).json({ success: false, error: 'Order ID and reason are required' });
    }

    const sellerOrder = await prisma.sellerOrder.findUnique({
      where: { id: sellerOrderId },
      include: { masterOrder: true, orderItems: true }
    });

    if (!sellerOrder || sellerOrder.masterOrder.customerId !== customerId) {
      return res.status(403).json({ success: false, error: 'Unauthorized to cancel this order' });
    }

    // Incompatible status check: cannot cancel once packed/shipped/delivered or already cancelled
    if (['SHIPPED', 'DELIVERED', 'CANCELLED'].includes(sellerOrder.status)) {
      return res.status(400).json({
        success: false,
        error: `Order cannot be cancelled because it is already ${sellerOrder.status.toLowerCase()}`
      });
    }

    // Check if pending cancellation already exists
    const existing = await prisma.cancellationRequest.findFirst({
      where: { sellerOrderId, status: 'PENDING' }
    });
    if (existing) {
      return res.status(400).json({ success: false, error: 'A cancellation request is already pending for this order' });
    }

    // If order is still unpaid or newly paid and before processing, can auto-approve or create request
    // Standard controlled cancellation creates a request for seller review
    const request = await prisma.cancellationRequest.create({
      data: {
        sellerOrderId,
        requestedBy: customerId,
        requestedRole: 'CUSTOMER',
        reason: reason.trim(),
        notes: notes?.trim() || null,
        status: 'PENDING'
      }
    });

    return res.status(201).json({
      success: true,
      data: request,
      message: 'Cancellation request submitted for seller review'
    });
  } catch (error) {
    console.error('Error requesting cancellation:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Seller or Admin reviews cancellation request (APPROVE or REJECT)
export const reviewCancellation = async (req: Request, res: Response) => {
  try {
    const { cancellationId } = req.params;
    const { action, reviewNotes } = req.body; // 'APPROVE' or 'REJECT'
    const userId = req.user!.userId;
    const role = req.user!.role;

    if (!['APPROVE', 'REJECT'].includes(action)) {
      return res.status(400).json({ success: false, error: "Action must be 'APPROVE' or 'REJECT'" });
    }

    const cancelReq = await prisma.cancellationRequest.findUnique({
      where: { id: cancellationId as string },
      include: {
        sellerOrder: {
          include: { orderItems: true, masterOrder: true }
        }
      }
    });

    if (!cancelReq) {
      return res.status(404).json({ success: false, error: 'Cancellation request not found' });
    }

    if (cancelReq.status !== 'PENDING') {
      return res.status(400).json({ success: false, error: `Cancellation request is already ${cancelReq.status.toLowerCase()}` });
    }

    if (role === 'SELLER' && cancelReq.sellerOrder.sellerId !== userId) {
      return res.status(403).json({ success: false, error: 'Unauthorized to review this cancellation request' });
    }

    const result = await prisma.$transaction(async (tx) => {
      const newStatus = action === 'APPROVE' ? 'APPROVED' : 'REJECTED';

      const updated = await tx.cancellationRequest.update({
        where: { id: cancellationId as string },
        data: {
          status: newStatus,
          reviewedBy: userId,
          reviewedAt: new Date(),
          reviewNotes: reviewNotes?.trim() || null
        }
      });

      if (action === 'APPROVE') {
        // Mark seller order as CANCELLED
        await tx.sellerOrder.update({
          where: { id: cancelReq.sellerOrderId },
          data: { status: 'CANCELLED' }
        });

        // Record history
        await tx.orderStatusHistory.create({
          data: {
            sellerOrderId: cancelReq.sellerOrderId,
            fromStatus: cancelReq.sellerOrder.status,
            toStatus: 'CANCELLED',
            changedByRole: role,
            changedById: userId,
            notes: `Cancellation approved: ${reviewNotes || cancelReq.reason}`
          }
        });

        // Restore stock for all products in this seller order
        for (const item of cancelReq.sellerOrder.orderItems) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } }
          });
        }

        // Check if all seller orders in this master order are cancelled
        const allSellerOrders = await tx.sellerOrder.findMany({
          where: { masterOrderId: cancelReq.sellerOrder.masterOrderId }
        });
        if (allSellerOrders.every(o => o.status === 'CANCELLED')) {
          await tx.masterOrder.update({
            where: { id: cancelReq.sellerOrder.masterOrderId },
            data: { paymentStatus: 'CANCELLED' }
          });
        }
      }

      return updated;
    });

    return res.status(200).json({
      success: true,
      data: result,
      message: `Cancellation request ${action.toLowerCase()}d successfully`
    });
  } catch (error) {
    console.error('Error reviewing cancellation:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Legacy direct order cancel (for customer direct cancel of master order before shipment)
export const cancelOrder = async (req: Request, res: Response) => {
  try {
    const customerId = req.user!.userId;
    const { id } = req.params;

    const order = await prisma.masterOrder.findUnique({
      where: { id: id as string },
      include: {
        sellerOrders: {
          include: { orderItems: true }
        }
      }
    });

    if (!order || order.customerId !== customerId) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    if (['SHIPPED', 'DELIVERED', 'CANCELLED'].includes(order.paymentStatus)) {
      return res.status(400).json({ success: false, error: `Order cannot be cancelled because it is already ${order.paymentStatus.toLowerCase()}` });
    }

    await prisma.$transaction(async (tx) => {
      await tx.masterOrder.update({
        where: { id: id as string },
        data: { paymentStatus: 'CANCELLED' }
      });

      await tx.sellerOrder.updateMany({
        where: { masterOrderId: id as string },
        data: { status: 'CANCELLED' }
      });

      for (const sellerOrder of order.sellerOrders) {
        await tx.orderStatusHistory.create({
          data: {
            sellerOrderId: sellerOrder.id,
            fromStatus: sellerOrder.status,
            toStatus: 'CANCELLED',
            changedByRole: 'CUSTOMER',
            changedById: customerId,
            notes: 'Customer direct order cancellation before fulfillment'
          }
        });

        for (const item of sellerOrder.orderItems) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } }
          });
        }
      }
    });

    return res.status(200).json({ success: true, message: 'Order cancelled successfully' });
  } catch (error) {
    console.error('Error cancelling order:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// ==========================================
// 4 & 5. CUSTOMER RETURN REQUESTS & LIFECYCLE
// ==========================================

const ALLOWED_RETURN_STATUS_TRANSITIONS: Record<string, string[]> = {
  REQUESTED: ['APPROVED', 'REJECTED'],
  APPROVED: ['RETURN_SHIPPED', 'REJECTED'],
  RETURN_SHIPPED: ['RETURN_RECEIVED'],
  RETURN_RECEIVED: ['INSPECTED'],
  INSPECTED: ['COMPLETED', 'REJECTED'],
  COMPLETED: [],
  REJECTED: []
};

// Customer submits a return request for an order item
export const requestReturn = async (req: Request, res: Response) => {
  try {
    const customerId = req.user!.userId;
    const { 
      sellerOrderId, 
      orderItemId, 
      reason, 
      evidenceUrl, 
      refundMethod 
    } = req.body;

    if (!sellerOrderId || !reason) {
      return res.status(400).json({ success: false, error: 'Order ID and reason are required' });
    }

    const sellerOrder = await prisma.sellerOrder.findUnique({
      where: { id: sellerOrderId },
      include: {
        masterOrder: true,
        orderItems: { include: { product: { include: { returnProfile: true } } } }
      }
    });

    if (!sellerOrder || sellerOrder.masterOrder.customerId !== customerId) {
      return res.status(403).json({ success: false, error: 'Unauthorized to request return for this order' });
    }

    // Returns only allowed for DELIVERED orders
    if (sellerOrder.status !== 'DELIVERED') {
      return res.status(400).json({ 
        success: false, 
        error: 'Returns can only be requested for orders that have been marked DELIVERED.' 
      });
    }

    // Verify order item exists if provided
    let targetItem = null;
    if (orderItemId) {
      targetItem = sellerOrder.orderItems.find(i => i.id === orderItemId);
      if (!targetItem) {
        return res.status(404).json({ success: false, error: 'Selected item not found in this order' });
      }

      // Prevent duplicate return requests for the same item
      const existingRequest = await prisma.returnRequest.findFirst({
        where: {
          orderItemId,
          status: { notIn: ['REJECTED'] }
        }
      });
      if (existingRequest) {
        return res.status(400).json({ 
          success: false, 
          error: 'An active return request already exists for this item.' 
        });
      }
    }

    // Validate return eligibility against Seller's Return Profile
    // 1. Check item-level return profile or seller default return profile
    let returnProfile = targetItem?.product?.returnProfile;
    if (!returnProfile) {
      returnProfile = await prisma.returnProfile.findFirst({
        where: { sellerId: sellerOrder.sellerId, isDefault: true }
      });
    }

    if (returnProfile) {
      if (!returnProfile.acceptReturns) {
        return res.status(400).json({ 
          success: false, 
          error: 'This seller does not accept returns for this product according to their return policy.' 
        });
      }

      // Check return eligibility window (in days from order delivery/creation)
      const windowDays = returnProfile.returnWindowDays || 14;
      const orderDate = new Date(sellerOrder.updatedAt || sellerOrder.createdAt);
      const daysSince = Math.floor((Date.now() - orderDate.getTime()) / (1000 * 60 * 60 * 24));
      if (daysSince > windowDays) {
        return res.status(400).json({ 
          success: false, 
          error: `Return window expired. Returns must be requested within ${windowDays} days of delivery.` 
        });
      }
    }

    const returnReq = await prisma.$transaction(async (tx) => {
      const r = await tx.returnRequest.create({
        data: {
          sellerOrderId,
          orderItemId: orderItemId || null,
          customerId,
          returnProfileId: returnProfile?.id || null,
          reason: reason.trim(),
          evidenceUrl: evidenceUrl?.trim() || null,
          status: 'REQUESTED',
          refundMethod: refundMethod || returnProfile?.refundMethod || 'MONEY_BACK',
          history: {
            create: {
              fromStatus: 'NONE',
              toStatus: 'REQUESTED',
              changedByRole: 'CUSTOMER',
              changedById: customerId,
              notes: reason.trim()
            }
          }
        },
        include: { history: true }
      });

      return r;
    });

    return res.status(201).json({
      success: true,
      data: returnReq,
      message: 'Return request submitted successfully'
    });
  } catch (error) {
    console.error('Error creating return request:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Seller or Admin updates return status (Lifecycle transitions)
export const updateReturnStatus = async (req: Request, res: Response) => {
  try {
    const { returnRequestId } = req.params;
    const { status, notes, returnTracking } = req.body;
    const userId = req.user!.userId;
    const role = req.user!.role;

    if (!status) {
      return res.status(400).json({ success: false, error: 'Status is required' });
    }

    const returnReq = await prisma.returnRequest.findUnique({
      where: { id: returnRequestId as string },
      include: { sellerOrder: true, orderItem: { include: { product: true } } }
    });

    if (!returnReq) {
      return res.status(404).json({ success: false, error: 'Return request not found' });
    }

    // Role ownership check
    if (role === 'SELLER' && returnReq.sellerOrder.sellerId !== userId) {
      return res.status(403).json({ success: false, error: 'Unauthorized to update this return request' });
    }

    // Customer can only update status to RETURN_SHIPPED (with tracking)
    if (role === 'CUSTOMER') {
      if (returnReq.customerId !== userId) {
        return res.status(403).json({ success: false, error: 'Unauthorized' });
      }
      if (status !== 'RETURN_SHIPPED') {
        return res.status(403).json({ success: false, error: 'Customers can only submit return shipment tracking' });
      }
    }

    // State transition validation
    const currentStatus = returnReq.status;
    const allowed = ALLOWED_RETURN_STATUS_TRANSITIONS[currentStatus] || [];
    if (role !== 'ADMIN' && !allowed.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Cannot transition return status from '${currentStatus}' to '${status}'. Allowed: ${allowed.join(', ') || 'None'}`
      });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updateData: any = {
        status,
        sellerNotes: role === 'SELLER' ? notes || returnReq.sellerNotes : returnReq.sellerNotes,
        adminNotes: role === 'ADMIN' ? notes || returnReq.adminNotes : returnReq.adminNotes
      };
      if (returnTracking) {
        updateData.returnTracking = returnTracking.trim();
      }

      const r = await tx.returnRequest.update({
        where: { id: returnRequestId as string },
        data: updateData
      });

      // Append immutable history
      await tx.returnStatusHistory.create({
        data: {
          returnRequestId: returnRequestId as string,
          fromStatus: currentStatus,
          toStatus: status,
          changedByRole: role,
          changedById: userId,
          notes: notes?.trim() || null
        }
      });

      // If return completed and inspected, optionally restore stock
      if (status === 'COMPLETED' && returnReq.orderItem) {
        await tx.product.update({
          where: { id: returnReq.orderItem.productId },
          data: { stock: { increment: returnReq.orderItem.quantity } }
        });
      }

      return r;
    });

    return res.status(200).json({
      success: true,
      data: updated,
      message: `Return status updated to ${status}`
    });
  } catch (error) {
    console.error('Error updating return status:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Seller views return requests for their orders
export const getSellerReturns = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const { status, page = '1', limit = '20' } = req.query;

    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit as string) || 20));
    const skip = (pageNum - 1) * limitNum;

    const where: any = { sellerOrder: { sellerId } };
    if (status && status !== 'ALL') {
      where.status = status as string;
    }

    const [returns, total] = await Promise.all([
      prisma.returnRequest.findMany({
        where,
        include: {
          sellerOrder: {
            select: { id: true, subtotalCents: true, status: true, createdAt: true }
          },
          orderItem: {
            include: { product: { select: { id: true, title: true, images: true } } }
          },
          customer: {
            select: { firstName: true, email: true }
          },
          history: { orderBy: { createdAt: 'desc' } }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum
      }),
      prisma.returnRequest.count({ where })
    ]);

    // Sanitize customer email for seller privacy
    const sanitizedReturns = returns.map(r => {
      let maskedEmail = '';
      if (r.customer?.email) {
        const parts = r.customer.email.split('@');
        maskedEmail = `${parts[0].slice(0, 2)}***@${parts[1] || ''}`;
      }
      return {
        ...r,
        customer: {
          firstName: r.customer?.firstName || 'Customer',
          maskedEmail
        }
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        returns: sanitizedReturns,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum) || 1
        }
      }
    });
  } catch (error) {
    console.error('Error fetching seller returns:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// ==========================================
// 6. ADMIN GLOBAL MONITORING & OVERSIGHT
// ==========================================

// Admin views all orders with global fulfillment and search
export const adminGetAllOrders = async (req: Request, res: Response) => {
  try {
    const { search, status, page = '1', limit = '20' } = req.query;

    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit as string) || 20));
    const skip = (pageNum - 1) * limitNum;

    const where: any = {};
    if (status && status !== 'ALL') {
      where.paymentStatus = status as OrderStatus;
    }

    if (search) {
      const q = (search as string).trim();
      where.OR = [
        { id: { contains: q, mode: 'insensitive' } },
        { customer: { email: { contains: q, mode: 'insensitive' } } },
        { customer: { firstName: { contains: q, mode: 'insensitive' } } },
        { customer: { lastName: { contains: q, mode: 'insensitive' } } }
      ];
    }

    const [orders, total] = await Promise.all([
      prisma.masterOrder.findMany({
        where,
        include: {
          customer: { select: { email: true, firstName: true, lastName: true } },
          sellerOrders: {
            include: {
              seller: { select: { email: true, store: { select: { name: true } } } },
              orderItems: { include: { product: { select: { title: true } } } },
              shipments: { include: { trackingUpdates: { orderBy: { timestamp: 'desc' } } } },
              statusHistory: { orderBy: { createdAt: 'desc' } },
              cancellationRequests: true,
              returnRequests: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum
      }),
      prisma.masterOrder.count({ where })
    ]);

    return res.status(200).json({
      success: true,
      data: {
        orders,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum) || 1
        }
      }
    });
  } catch (error) {
    console.error('Error fetching all orders:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin views all shipments across platform
export const adminGetAllShipments = async (req: Request, res: Response) => {
  try {
    const shipments = await prisma.shipment.findMany({
      include: {
        sellerOrder: {
          include: {
            seller: { select: { email: true, store: { select: { name: true } } } },
            masterOrder: { select: { customer: { select: { email: true, firstName: true } } } }
          }
        },
        trackingUpdates: { orderBy: { timestamp: 'desc' } }
      },
      orderBy: { updatedAt: 'desc' }
    });
    return res.status(200).json({ success: true, data: shipments });
  } catch (error) {
    console.error('Error fetching shipments:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin views all cancellations
export const adminGetCancellations = async (req: Request, res: Response) => {
  try {
    const cancellations = await prisma.cancellationRequest.findMany({
      include: {
        sellerOrder: {
          include: {
            seller: { select: { email: true, store: { select: { name: true } } } },
            masterOrder: { select: { customer: { select: { email: true, firstName: true } } } }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    return res.status(200).json({ success: true, data: cancellations });
  } catch (error) {
    console.error('Error fetching cancellations:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin views all return requests
export const adminGetAllReturns = async (req: Request, res: Response) => {
  try {
    const returns = await prisma.returnRequest.findMany({
      include: {
        customer: { select: { email: true, firstName: true, lastName: true } },
        orderItem: { include: { product: { select: { title: true } } } },
        sellerOrder: {
          include: {
            seller: { select: { email: true, store: { select: { name: true } } } }
          }
        },
        history: { orderBy: { createdAt: 'desc' } }
      },
      orderBy: { createdAt: 'desc' }
    });
    return res.status(200).json({ success: true, data: returns });
  } catch (error) {
    console.error('Error fetching returns:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin views all payments
export const adminGetPayments = async (req: Request, res: Response) => {
  try {
    const payments = await prisma.masterOrder.findMany({
      select: {
        id: true,
        totalAmountCents: true,
        taxAmountCents: true,
        shippingAmountCents: true,
        paymentStatus: true,
        paymentMethod: true,
        paymentProviderRef: true,
        createdAt: true,
        customer: { select: { email: true } },
        sellerOrders: {
          select: { id: true, subtotalCents: true, commissionCents: true, sellerId: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    return res.status(200).json({ success: true, data: payments });
  } catch (error) {
    console.error('Error fetching payments:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin marks payment as collected
export const adminMarkPaymentCollected = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const masterOrder = await prisma.masterOrder.findUnique({
      where: { id: id as string },
      include: { sellerOrders: true }
    });

    if (!masterOrder) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }

    if (masterOrder.paymentStatus === 'PAID') {
      return res.status(400).json({ success: false, error: 'Order is already marked as paid' });
    }

    await prisma.$transaction(async (tx) => {
      await tx.masterOrder.update({
        where: { id: id as string },
        data: { paymentStatus: 'PAID' }
      });

      await tx.sellerOrder.updateMany({
        where: { masterOrderId: id as string },
        data: { status: 'PAID' }
      });

      for (const sellerOrder of masterOrder.sellerOrders) {
        const netCreditCents = sellerOrder.subtotalCents - sellerOrder.commissionCents;
        if (netCreditCents > 0) {
          await tx.sellerLedger.create({
            data: {
              sellerId: sellerOrder.sellerId,
              amountCents: netCreditCents,
              transactionType: 'SALE',
              referenceId: sellerOrder.id
            }
          });
        }
      }
    });

    await logAdminAction(req.user!.userId, 'MARK_PAYMENT_COLLECTED', id as string, {
      totalAmountCents: masterOrder.totalAmountCents,
      paymentMethod: masterOrder.paymentMethod
    });

    return res.status(200).json({ success: true, message: 'Payment marked as collected and seller ledgers credited' });
  } catch (error) {
    console.error('Error marking payment collected:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

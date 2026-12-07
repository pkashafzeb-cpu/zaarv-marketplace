import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logAdminAction } from '../utils/audit.util';
import { isCloudinaryConfigured, uploadBufferToCloudinary } from '../utils/cloudinary';

const prisma = new PrismaClient();

// Customer opens a dispute
export const openDispute = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.userId;
    const { sellerOrderId, reason, evidenceUrl } = req.body;

    if (!sellerOrderId || !reason) {
      return res.status(400).json({ success: false, error: 'Seller order ID and reason are required' });
    }

    // Verify the customer owns this order
    const sellerOrder = await prisma.sellerOrder.findUnique({
      where: { id: sellerOrderId },
      include: { masterOrder: true }
    });

    if (!sellerOrder || sellerOrder.masterOrder.customerId !== userId) {
      return res.status(403).json({ success: false, error: 'Unauthorized' });
    }

    let finalEvidenceUrl = evidenceUrl || null;
    if (req.file) {
      if (isCloudinaryConfigured()) {
        finalEvidenceUrl = await uploadBufferToCloudinary(req.file.buffer, 'zaarve/disputes', 'image');
      } else {
        finalEvidenceUrl = `/uploads/evidence/${req.file.filename}`;
      }
    }

    const dispute = await prisma.dispute.create({
      data: { sellerOrderId, reason, evidenceUrl: finalEvidenceUrl, status: 'OPEN' }
    });

    // Notify seller of new dispute
    await prisma.notification.create({
      data: {
        userId: sellerOrder.sellerId,
        type: 'DISPUTE',
        category: 'DISPUTE',
        title: 'New Dispute Opened',
        message: `A customer opened a dispute on order #${sellerOrder.masterOrderId.slice(0, 8).toUpperCase()}.`,
        link: `/seller/disputes`
      }
    });

    return res.status(201).json({ success: true, data: dispute });
  } catch (error) {
    console.error('Error opening dispute:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Seller views their disputes (Task 3.4)
export const getSellerDisputes = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const { status, page = '1', limit = '10' } = req.query;

    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit as string) || 10));
    const skip = (pageNum - 1) * limitNum;

    const where: any = {
      sellerOrder: { sellerId }
    };
    if (status && status !== 'ALL') {
      where.status = status as any;
    }

    const [disputes, total] = await Promise.all([
      prisma.dispute.findMany({
        where,
        include: {
          sellerOrder: {
            select: {
              id: true,
              subtotalCents: true,
              status: true,
              createdAt: true,
              orderItems: {
                select: {
                  id: true,
                  quantity: true,
                  priceAtPurchase: true,
                  product: { select: { title: true, images: true } }
                }
              },
              masterOrder: {
                select: {
                  id: true,
                  createdAt: true,
                  paymentMethod: true,
                  customer: {
                    select: {
                      firstName: true,
                      lastName: true,
                      email: true
                    }
                  }
                }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum
      }),
      prisma.dispute.count({ where })
    ]);

    // Privacy-sanitize customer email (e.g. j***@example.com) while keeping customer first name
    const sanitizedDisputes = disputes.map(d => {
      const cust = d.sellerOrder?.masterOrder?.customer;
      let maskedEmail = '';
      if (cust?.email) {
        const parts = cust.email.split('@');
        maskedEmail = `${parts[0].slice(0, 2)}***@${parts[1] || ''}`;
      }
      return {
        ...d,
        sellerOrder: {
          ...d.sellerOrder,
          masterOrder: {
            ...d.sellerOrder?.masterOrder,
            customer: {
              firstName: cust?.firstName || 'Customer',
              maskedEmail
            }
          }
        }
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        disputes: sanitizedDisputes,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum) || 1
        }
      }
    });
  } catch (error) {
    console.error('Error fetching seller disputes:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Seller responds to a dispute with evidence (Task 3.4)
export const sellerRespondDispute = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const { disputeId, sellerResponse, sellerEvidenceUrl } = req.body;

    if (!disputeId) {
      return res.status(400).json({ success: false, error: 'Dispute ID is required' });
    }

    if (!sellerResponse || !sellerResponse.trim()) {
      return res.status(400).json({ success: false, error: 'Response message is required' });
    }

    const dispute = await prisma.dispute.findUnique({
      where: { id: disputeId },
      include: { sellerOrder: true }
    });

    if (!dispute || dispute.sellerOrder.sellerId !== sellerId) {
      return res.status(403).json({ success: false, error: 'Unauthorized to respond to this dispute' });
    }

    // Sellers cannot modify resolved or closed disputes
    if (dispute.status === 'RESOLVED' || dispute.status === 'CLOSED') {
      return res.status(400).json({
        success: false,
        error: `Dispute is already ${dispute.status} and cannot be modified.`
      });
    }

    const finalEvidenceUrl = req.file 
      ? `/uploads/evidence/${req.file.filename}` 
      : (sellerEvidenceUrl || dispute.sellerEvidenceUrl);

    const updated = await prisma.dispute.update({
      where: { id: disputeId },
      data: {
        sellerResponse: sellerResponse.trim(),
        sellerEvidenceUrl: finalEvidenceUrl,
        status: 'PENDING_CUSTOMER' // Submits response for customer / admin review
      }
    });

    return res.status(200).json({ 
      success: true, 
      data: updated,
      message: 'Response and evidence submitted successfully' 
    });
  } catch (error) {
    console.error('Error responding to dispute:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin views all disputes
export const getDisputes = async (req: Request, res: Response) => {
  try {
    const disputes = await prisma.dispute.findMany({
      include: {
        sellerOrder: {
          include: {
            seller: { select: { email: true } },
            masterOrder: { select: { customer: { select: { email: true, firstName: true, lastName: true } } } }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    return res.status(200).json({ success: true, data: disputes });
  } catch (error) {
    console.error('Error fetching disputes:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin resolves a dispute
export const resolveDispute = async (req: Request, res: Response) => {
  try {
    const { disputeId } = req.params;
    const { status } = req.body; // RESOLVED or CLOSED

    if (!status || !['RESOLVED', 'CLOSED'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Status must be RESOLVED or CLOSED' });
    }

    const dispute = await prisma.dispute.findUnique({ where: { id: disputeId } });
    if (!dispute) {
      return res.status(404).json({ success: false, error: 'Dispute not found' });
    }

    const updated = await prisma.dispute.update({
      where: { id: disputeId },
      data: { status }
    });

    await logAdminAction(req.user!.userId, `RESOLVE_DISPUTE_${status}`, disputeId);

    return res.status(200).json({ success: true, data: updated, message: 'Dispute resolved' });
  } catch (error) {
    console.error('Error resolving dispute:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

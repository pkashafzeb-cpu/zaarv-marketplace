import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { logAdminAction } from '../utils/audit.util';

const prisma = new PrismaClient();

// Get real hourly sales breakdown for chart
// Only includes non-cancelled, paid/confirmed orders
const getHourlySalesBreakdown = async (sellerId?: string) => {
  const hours = [
    '12:00 AM', '2:00 AM', '4:00 AM', '6:00 AM', '8:00 AM', '10:00 AM',
    '12:00 PM', '2:00 PM', '4:00 PM', '6:00 PM', '8:00 PM', '10:00 PM'
  ];

  // Fetch actual orders — exclude cancelled and unpaid (PENDING_PAYMENT) orders
  const whereClause: any = {
    status: { notIn: ['CANCELLED', 'PENDING_PAYMENT'] }
  };
  if (sellerId) whereClause.sellerId = sellerId;

  const orders = await prisma.sellerOrder.findMany({
    where: whereClause,
    select: { subtotalCents: true, createdAt: true }
  });

  // Calculate real hourly breakdown from existing order timestamps
  const currentSalesData = hours.map((hour, idx) => {
    const ordersInHour = orders.filter(o => {
      const orderHour = new Date(o.createdAt).getHours();
      return orderHour >= idx * 2 && orderHour < (idx + 1) * 2;
    });

    const realCents = ordersInHour.reduce((sum, o) => sum + o.subtotalCents, 0);
    const sales = realCents > 0 ? Math.round(realCents / 100) : 0;

    return {
      time: hour,
      sales,
      prevSales: 0
    };
  });

  return currentSalesData;
};

// Seller Dashboard overview
export const getSellerDashboard = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;

    const [
      totalOrders,
      pendingOrders,
      shippedOrders,
      totalProducts,
      lowStockProducts,
      outOfStockProducts,
      openDisputes,
      pendingReturns,
      kycStatus,
      subscription,
      ledgerEntries
    ] = await Promise.all([
      prisma.sellerOrder.count({ where: { sellerId } }),
      prisma.sellerOrder.count({ where: { sellerId, status: { in: ['PAID', 'PROCESSING'] } } }),
      prisma.sellerOrder.count({ where: { sellerId, status: 'SHIPPED' } }),
      prisma.product.count({ where: { sellerId } }),
      prisma.product.count({ where: { sellerId, stock: { lte: 5, gt: 0 } } }),
      prisma.product.count({ where: { sellerId, stock: 0 } }),
      prisma.dispute.count({ where: { sellerOrder: { sellerId }, status: 'OPEN' } }),
      prisma.dispute.count({ where: { sellerOrder: { sellerId }, status: 'PENDING_SELLER' } }),
      prisma.kYCVerification.findUnique({ where: { sellerId }, select: { status: true } }),
      prisma.sellerSubscription.findUnique({ where: { sellerId }, select: { isActive: true, endDate: true } }),
      prisma.sellerLedger.findMany({ where: { sellerId }, orderBy: { createdAt: 'desc' }, take: 10 })
    ]);

    // Calculate total earnings
    const earnings = await prisma.sellerLedger.aggregate({
      where: { sellerId },
      _sum: { amountCents: true }
    });

    const salesAggregate = await prisma.sellerOrder.aggregate({
      where: { sellerId, status: { notIn: ['CANCELLED', 'PENDING_PAYMENT'] } },
      _sum: { subtotalCents: true }
    });

    const hourlyChart = await getHourlySalesBreakdown(sellerId);

    return res.status(200).json({
      success: true,
      data: {
        totalOrders,
        pendingOrders,
        shippedOrders,
        totalProducts,
        lowStockProducts,
        outOfStockProducts,
        openDisputes,
        pendingReturns,
        verificationStatus: kycStatus?.status || 'NOT_SUBMITTED',
        subscription,
        totalSalesCents: salesAggregate._sum.subtotalCents || 0,
        balanceCents: earnings._sum.amountCents || 0,
        recentLedger: ledgerEntries,
        hourlyChart,
        metrics: {
          visitors: null,
          conversionRate: null,
          ordersToFulfill: pendingOrders,
          highRiskOrders: openDisputes,
          chargebacks: 0
        }
      }
    });
  } catch (error) {
    console.error('Error fetching seller dashboard:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin Dashboard Overview Stats & Chart
export const getAdminDashboardStats = async (req: Request, res: Response) => {
  try {
    const [totalUsers, activeStores, pendingKYC, totalOrders] = await Promise.all([
      prisma.user.count(),
      prisma.store.count(),
      prisma.kYCVerification.count({ where: { status: 'PENDING' } }),
      prisma.masterOrder.count()
    ]);

    const salesAggregate = await prisma.masterOrder.aggregate({
      where: { paymentStatus: { notIn: ['CANCELLED', 'PENDING_PAYMENT'] } },
      _sum: { totalAmountCents: true }
    });

    const [ordersToFulfill, highRiskOrders] = await Promise.all([
      prisma.sellerOrder.count({ where: { status: { in: ['PAID', 'PROCESSING'] } } }),
      prisma.dispute.count({ where: { status: 'OPEN' } })
    ]);

    const hourlyChart = await getHourlySalesBreakdown();

    return res.status(200).json({
      success: true,
      data: {
        totalUsers,
        activeStores,
        pendingKYC,
        totalSalesCents: salesAggregate._sum.totalAmountCents || 0,
        totalOrders: totalOrders || 0,
        hourlyChart,
        metrics: {
          visitors: null,
          conversionRate: null,
          ordersToFulfill,
          highRiskOrders,
          chargebacks: 0
        }
      }
    });
  } catch (error) {
    console.error('Error fetching admin dashboard stats:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin views seller balances
export const getSellerBalances = async (req: Request, res: Response) => {
  try {
    const sellers = await prisma.user.findMany({
      where: { role: 'SELLER' },
      select: {
        id: true, email: true, firstName: true, lastName: true,
        ledgers: { select: { amountCents: true } }
      }
    });

    const result = sellers.map(seller => ({
      ...seller,
      balanceCents: seller.ledgers.reduce((sum, l) => sum + l.amountCents, 0),
      ledgers: undefined
    }));

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error('Error fetching seller balances:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin creates a payout record
export const createPayout = async (req: Request, res: Response) => {
  try {
    const { sellerId, amountCents, providerRef } = req.body;

    if (!sellerId || typeof amountCents !== 'number' || amountCents <= 0) {
      return res.status(400).json({ success: false, error: 'sellerId and a positive amountCents are required' });
    }

    // Use a transaction with a row-level lock on the User record.
    // This serializes concurrent payout requests for the same seller,
    // ensuring two simultaneous requests cannot both read the same balance and overdraft.
    const payout = await prisma.$transaction(async (tx) => {
      // 1. Lock the seller record to prevent race conditions
      await tx.$executeRaw`SELECT id FROM "User" WHERE id = ${sellerId} FOR UPDATE`;

      // 2. Calculate current available balance inside the locked transaction
      const balanceAgg = await tx.sellerLedger.aggregate({
        where: { sellerId },
        _sum: { amountCents: true }
      });
      const availableBalanceCents = balanceAgg._sum.amountCents || 0;

      if (amountCents > availableBalanceCents) {
        throw new Error(
          `INSUFFICIENT_BALANCE: Requested ${amountCents} cents but seller only has ${availableBalanceCents} cents available.`
        );
      }

      // 3. Create payout record
      const newPayout = await tx.payout.create({
        data: { sellerId, amountCents, status: 'SENT', providerRef }
      });

      // 4. Debit the seller ledger
      await tx.sellerLedger.create({
        data: {
          sellerId,
          amountCents: -amountCents, // Negative = debit
          transactionType: 'PAYOUT',
          referenceId: newPayout.id
        }
      });

      return newPayout;
    });

    await logAdminAction(req.user!.userId, 'CREATE_PAYOUT', sellerId, { amountCents, providerRef });

    return res.status(201).json({ success: true, data: payout });
  } catch (error: any) {
    if (error.message?.startsWith('INSUFFICIENT_BALANCE')) {
      return res.status(400).json({ success: false, error: error.message.replace('INSUFFICIENT_BALANCE: ', '') });
    }
    console.error('Error creating payout:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin views payout history (with optional filtering & pagination)
export const getPayouts = async (req: Request, res: Response) => {
  try {
    const { status, sellerId, page, limit } = req.query;
    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const take = Math.min(100, Math.max(1, parseInt(limit as string) || 20));
    const skip = (pageNum - 1) * take;

    const whereClause: any = {};
    if (status && status !== 'ALL') {
      whereClause.status = status as string;
    }
    if (sellerId) {
      whereClause.sellerId = sellerId as string;
    }

    const [totalCount, payouts, pendingCount, completedSum, pendingSum] = await Promise.all([
      prisma.payout.count({ where: whereClause }),
      prisma.payout.findMany({
        where: whereClause,
        include: {
          seller: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              store: { select: { name: true } }
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take
      }),
      prisma.payout.count({ where: { status: 'PENDING' } }),
      prisma.payout.aggregate({
        where: { status: { in: ['SENT', 'COMPLETED'] } },
        _sum: { amountCents: true }
      }),
      prisma.payout.aggregate({
        where: { status: 'PENDING' },
        _sum: { amountCents: true }
      })
    ]);

    return res.status(200).json({
      success: true,
      data: payouts,
      meta: {
        page: pageNum,
        limit: take,
        total: totalCount,
        totalPages: Math.ceil(totalCount / take),
        summary: {
          pendingCount,
          completedTotalCents: completedSum._sum.amountCents || 0,
          pendingTotalCents: pendingSum._sum.amountCents || 0
        }
      }
    });
  } catch (error) {
    console.error('Error fetching payouts:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Seller requests a payout (SELLER role)
export const sellerRequestPayout = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const { amountCents } = req.body;

    if (typeof amountCents !== 'number' || amountCents <= 0) {
      return res.status(400).json({ success: false, error: 'A positive amountCents integer is required' });
    }

    // Atomic transaction with row lock on the seller User row
    const payout = await prisma.$transaction(async (tx) => {
      // 1. Lock the seller row to prevent race conditions
      await tx.$executeRaw`SELECT id FROM "User" WHERE id = ${sellerId} FOR UPDATE`;

      // 2. Check current available balance
      const balanceAgg = await tx.sellerLedger.aggregate({
        where: { sellerId },
        _sum: { amountCents: true }
      });
      const availableBalanceCents = balanceAgg._sum.amountCents || 0;

      if (amountCents > availableBalanceCents) {
        throw new Error(
          `INSUFFICIENT_BALANCE: Requested ${amountCents} cents but available balance is only ${availableBalanceCents} cents.`
        );
      }

      // 3. Create Payout in PENDING status
      const newPayout = await tx.payout.create({
        data: {
          sellerId,
          amountCents,
          status: 'PENDING',
          providerRef: null
        }
      });

      // 4. Debit seller ledger immediately with PAYOUT_REQUEST so funds cannot be double-spent
      await tx.sellerLedger.create({
        data: {
          sellerId,
          amountCents: -amountCents,
          transactionType: 'PAYOUT_REQUEST',
          referenceId: newPayout.id
        }
      });

      return newPayout;
    });

    return res.status(201).json({
      success: true,
      data: payout,
      message: 'Payout request submitted successfully and is pending review.'
    });
  } catch (error: any) {
    if (error.message?.startsWith('INSUFFICIENT_BALANCE')) {
      return res.status(400).json({ success: false, error: error.message.replace('INSUFFICIENT_BALANCE: ', '') });
    }
    console.error('Error submitting payout request:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin reviews/updates a payout status (ADMIN role: APPROVED, REJECTED, PROCESSING, COMPLETED)
export const adminReviewPayout = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, providerRef, adminNote } = req.body;

    const validStatuses = ['PENDING', 'APPROVED', 'PROCESSING', 'SENT', 'COMPLETED', 'REJECTED', 'FAILED'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    const payout = await prisma.payout.findUnique({ where: { id: id as string } });
    if (!payout) {
      return res.status(404).json({ success: false, error: 'Payout not found' });
    }

    if (payout.status === 'REJECTED' || payout.status === 'COMPLETED' || payout.status === 'SENT') {
      return res.status(400).json({
        success: false,
        error: `Payout has already been finalized as ${payout.status} and cannot be modified.`
      });
    }

    // Atomic transaction: if rejected, credit back the seller's ledger balance
    const updatedPayout = await prisma.$transaction(async (tx) => {
      if (status === 'REJECTED') {
        // Lock seller record
        await tx.$executeRaw`SELECT id FROM "User" WHERE id = ${payout.sellerId} FOR UPDATE`;

        // Re-credit the seller's balance
        await tx.sellerLedger.create({
          data: {
            sellerId: payout.sellerId,
            amountCents: payout.amountCents, // Positive reversal
            transactionType: 'PAYOUT_REVERSAL',
            referenceId: payout.id
          }
        });
      }

      return tx.payout.update({
        where: { id: payout.id },
        data: {
          status,
          providerRef: providerRef || payout.providerRef,
          adminNote: adminNote || payout.adminNote
        }
      });
    });

    await logAdminAction(req.user!.userId, `PAYOUT_${status}`, payout.id, {
      sellerId: payout.sellerId,
      amountCents: payout.amountCents,
      status,
      adminNote
    });

    return res.status(200).json({
      success: true,
      data: updatedPayout,
      message: `Payout status updated to ${status}`
    });
  } catch (error) {
    console.error('Error reviewing payout:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Seller views their own payout history with status filter, pagination and summary totals (Task 3.1)
export const getSellerPayoutHistory = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const { status, page = '1', limit = '10' } = req.query;

    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit as string) || 10));
    const skip = (pageNum - 1) * limitNum;

    const where: any = { sellerId };
    if (status && status !== 'ALL') {
      where.status = status as string;
    }

    const [payouts, total, allSellerPayouts] = await Promise.all([
      prisma.payout.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum
      }),
      prisma.payout.count({ where }),
      // Calculate totals across all statuses for this seller
      prisma.payout.findMany({
        where: { sellerId },
        select: { amountCents: true, status: true }
      })
    ]);

    let totalRequestedCents = 0;
    let completedTotalCents = 0;
    let rejectedTotalCents = 0;
    let pendingTotalCents = 0;

    for (const p of allSellerPayouts) {
      totalRequestedCents += p.amountCents;
      if (p.status === 'COMPLETED' || p.status === 'SENT') {
        completedTotalCents += p.amountCents;
      } else if (p.status === 'REJECTED' || p.status === 'FAILED') {
        rejectedTotalCents += p.amountCents;
      } else if (p.status === 'PENDING' || p.status === 'APPROVED' || p.status === 'PROCESSING') {
        pendingTotalCents += p.amountCents;
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        payouts,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum) || 1
        },
        summary: {
          totalRequestedCents,
          completedTotalCents,
          rejectedTotalCents,
          pendingTotalCents
        }
      }
    });
  } catch (error) {
    console.error('Error fetching seller payout history:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Seller Financial Ledger with filters, pagination and summary (SELLER role)
export const getSellerLedger = async (req: Request, res: Response) => {
  try {
    const sellerId = req.user!.userId;
    const { type, page, limit } = req.query;

    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const take = Math.min(100, Math.max(1, parseInt(limit as string) || 20));
    const skip = (pageNum - 1) * take;

    const whereClause: any = { sellerId };
    if (type && type !== 'ALL') {
      whereClause.transactionType = type as string;
    }

    const [totalCount, rawEntries, balanceAgg, earningsAgg, payoutsAgg, refundsAgg, adjustmentsAgg] = await Promise.all([
      prisma.sellerLedger.count({ where: whereClause }),
      prisma.sellerLedger.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        skip,
        take
      }),
      prisma.sellerLedger.aggregate({
        where: { sellerId },
        _sum: { amountCents: true }
      }),
      prisma.sellerLedger.aggregate({
        where: { sellerId, amountCents: { gt: 0 } },
        _sum: { amountCents: true }
      }),
      prisma.sellerLedger.aggregate({
        where: { sellerId, transactionType: { in: ['PAYOUT', 'PAYOUT_REQUEST'] } },
        _sum: { amountCents: true }
      }),
      prisma.sellerLedger.aggregate({
        where: { sellerId, transactionType: 'REFUND' },
        _sum: { amountCents: true }
      }),
      prisma.sellerLedger.aggregate({
        where: { sellerId, transactionType: 'COMMISSION_ADJUSTMENT' },
        _sum: { amountCents: true }
      })
    ]);

    // Format human-friendly descriptions
    const entries = rawEntries.map(entry => {
      let description = 'General ledger entry';
      if (entry.transactionType === 'SALE') {
        description = 'Net earnings from completed customer order';
      } else if (entry.transactionType === 'PAYOUT') {
        description = 'Payout completed to bank account';
      } else if (entry.transactionType === 'PAYOUT_REQUEST') {
        description = 'Payout requested (holding for review)';
      } else if (entry.transactionType === 'PAYOUT_REVERSAL') {
        description = 'Payout request rejected / funds returned to balance';
      } else if (entry.transactionType === 'REFUND') {
        description = 'Customer return / manual refund debit';
      } else if (entry.transactionType === 'COMMISSION_ADJUSTMENT') {
        description = entry.amountCents >= 0 ? 'Commission rebate credit' : 'Fee / commission adjustment debit';
      } else if (entry.transactionType === 'SUBSCRIPTION_FEE') {
        description = 'Seller subscription plan fee';
      }

      return {
        ...entry,
        description
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        entries,
        summary: {
          availableBalanceCents: balanceAgg._sum.amountCents || 0,
          totalEarningsCents: earningsAgg._sum.amountCents || 0,
          totalPayoutsCents: Math.abs(payoutsAgg._sum.amountCents || 0),
          totalRefundsCents: Math.abs(refundsAgg._sum.amountCents || 0),
          totalAdjustmentsCents: adjustmentsAgg._sum.amountCents || 0
        },
        pagination: {
          page: pageNum,
          limit: take,
          total: totalCount,
          totalPages: Math.ceil(totalCount / take)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching seller ledger:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin creates a manual refund record (ADMIN role)
export const createManualRefund = async (req: Request, res: Response) => {
  try {
    const adminId = req.user!.userId;
    const { masterOrderId, sellerOrderId, amountCents, reason, isDeductedFromSeller, notes } = req.body;

    if (!masterOrderId || typeof amountCents !== 'number' || amountCents <= 0 || !reason) {
      return res.status(400).json({
        success: false,
        error: 'masterOrderId, a positive amountCents integer, and a reason are required'
      });
    }

    // 1. Verify master order exists
    const masterOrder = await prisma.masterOrder.findUnique({
      where: { id: masterOrderId },
      include: { sellerOrders: true }
    });

    if (!masterOrder) {
      return res.status(404).json({ success: false, error: 'Master order not found' });
    }

    // 2. Identify target seller
    let targetSellerId = '';
    let targetSellerOrderId = sellerOrderId;

    if (sellerOrderId) {
      const so = masterOrder.sellerOrders.find(s => s.id === sellerOrderId);
      if (!so) {
        return res.status(400).json({ success: false, error: 'The specified sellerOrderId does not belong to this master order' });
      }
      targetSellerId = so.sellerId;
    } else if (masterOrder.sellerOrders.length === 1) {
      targetSellerId = masterOrder.sellerOrders[0].sellerId;
      targetSellerOrderId = masterOrder.sellerOrders[0].id;
    } else {
      return res.status(400).json({
        success: false,
        error: 'Master order contains multiple sellers. Please specify which sellerOrderId this refund applies to.'
      });
    }

    // 3. Duplicate and boundary check: Ensure total refunds do not exceed order total
    const existingRefunds = await prisma.refundRecord.aggregate({
      where: { masterOrderId },
      _sum: { amountCents: true }
    });

    const alreadyRefundedCents = existingRefunds._sum.amountCents || 0;
    if (alreadyRefundedCents + amountCents > masterOrder.totalAmountCents) {
      return res.status(400).json({
        success: false,
        error: `Total refunds cannot exceed the order total of ${masterOrder.totalAmountCents} cents. Already refunded: ${alreadyRefundedCents} cents.`
      });
    }

    const shouldDebitSeller = isDeductedFromSeller !== false;

    // 4. Atomic transaction: create refund record and debit seller ledger if applicable
    const refundRecord = await prisma.$transaction(async (tx) => {
      if (shouldDebitSeller) {
        // Lock seller row
        await tx.$executeRaw`SELECT id FROM "User" WHERE id = ${targetSellerId} FOR UPDATE`;
      }

      const created = await tx.refundRecord.create({
        data: {
          masterOrderId,
          sellerOrderId: targetSellerOrderId,
          customerId: masterOrder.customerId,
          sellerId: targetSellerId,
          adminId,
          amountCents,
          reason,
          status: 'RECORDED',
          isDeductedFromSeller: shouldDebitSeller,
          notes: notes || null
        }
      });

      if (shouldDebitSeller) {
        await tx.sellerLedger.create({
          data: {
            sellerId: targetSellerId,
            amountCents: -amountCents,
            transactionType: 'REFUND',
            referenceId: created.id
          }
        });
      }

      return created;
    });

    await logAdminAction(adminId, 'CREATE_MANUAL_REFUND', refundRecord.id, {
      masterOrderId,
      targetSellerId,
      amountCents,
      reason,
      shouldDebitSeller
    });

    return res.status(201).json({
      success: true,
      data: refundRecord,
      message: 'Manual refund record created successfully'
    });
  } catch (error) {
    console.error('Error creating manual refund:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin views refund records (ADMIN role)
export const getRefundRecords = async (req: Request, res: Response) => {
  try {
    const { masterOrderId, sellerId, page, limit } = req.query;
    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const take = Math.min(100, Math.max(1, parseInt(limit as string) || 20));
    const skip = (pageNum - 1) * take;

    const whereClause: any = {};
    if (masterOrderId) whereClause.masterOrderId = masterOrderId as string;
    if (sellerId) whereClause.sellerId = sellerId as string;

    const [totalCount, refunds, sumAgg] = await Promise.all([
      prisma.refundRecord.count({ where: whereClause }),
      prisma.refundRecord.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        skip,
        take
      }),
      prisma.refundRecord.aggregate({
        where: whereClause,
        _sum: { amountCents: true }
      })
    ]);

    return res.status(200).json({
      success: true,
      data: refunds,
      meta: {
        page: pageNum,
        limit: take,
        total: totalCount,
        totalPages: Math.ceil(totalCount / take),
        totalRefundedCents: sumAgg._sum.amountCents || 0
      }
    });
  } catch (error) {
    console.error('Error fetching refunds:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin creates commission adjustment (ADMIN role)
export const createCommissionAdjustment = async (req: Request, res: Response) => {
  try {
    const adminId = req.user!.userId;
    const { sellerId, amountCents, reason, referenceNote } = req.body;

    if (!sellerId || typeof amountCents !== 'number' || amountCents === 0 || !reason) {
      return res.status(400).json({
        success: false,
        error: 'sellerId, a non-zero amountCents integer, and a reason are required'
      });
    }

    const seller = await prisma.user.findUnique({
      where: { id: sellerId },
      select: { id: true, role: true }
    });

    if (!seller || seller.role !== 'SELLER') {
      return res.status(404).json({ success: false, error: 'Seller not found' });
    }

    // Atomic transaction with row lock
    const adjustment = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT id FROM "User" WHERE id = ${sellerId} FOR UPDATE`;

      // If debiting (negative amount), check that available balance does not drop below 0
      if (amountCents < 0) {
        const balanceAgg = await tx.sellerLedger.aggregate({
          where: { sellerId },
          _sum: { amountCents: true }
        });
        const currentBalance = balanceAgg._sum.amountCents || 0;
        if (Math.abs(amountCents) > currentBalance) {
          throw new Error(
            `INSUFFICIENT_BALANCE: Adjustment debit of ${Math.abs(amountCents)} cents exceeds seller balance of ${currentBalance} cents.`
          );
        }
      }

      const created = await tx.commissionAdjustment.create({
        data: {
          sellerId,
          adminId,
          amountCents,
          reason,
          referenceNote: referenceNote || null
        }
      });

      await tx.sellerLedger.create({
        data: {
          sellerId,
          amountCents,
          transactionType: 'COMMISSION_ADJUSTMENT',
          referenceId: created.id
        }
      });

      return created;
    });

    await logAdminAction(adminId, 'COMMISSION_ADJUSTMENT', adjustment.id, {
      sellerId,
      amountCents,
      reason,
      referenceNote
    });

    return res.status(201).json({
      success: true,
      data: adjustment,
      message: amountCents > 0
        ? `Credited ${amountCents} cents to seller balance`
        : `Debited ${Math.abs(amountCents)} cents from seller balance`
    });
  } catch (error: any) {
    if (error.message?.startsWith('INSUFFICIENT_BALANCE')) {
      return res.status(400).json({ success: false, error: error.message.replace('INSUFFICIENT_BALANCE: ', '') });
    }
    console.error('Error creating commission adjustment:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

// Admin views commission adjustments (ADMIN role)
export const getCommissionAdjustments = async (req: Request, res: Response) => {
  try {
    const { sellerId, page, limit } = req.query;
    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const take = Math.min(100, Math.max(1, parseInt(limit as string) || 20));
    const skip = (pageNum - 1) * take;

    const whereClause: any = {};
    if (sellerId) whereClause.sellerId = sellerId as string;

    const [totalCount, adjustments] = await Promise.all([
      prisma.commissionAdjustment.count({ where: whereClause }),
      prisma.commissionAdjustment.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        skip,
        take
      })
    ]);

    return res.status(200).json({
      success: true,
      data: adjustments,
      meta: {
        page: pageNum,
        limit: take,
        total: totalCount,
        totalPages: Math.ceil(totalCount / take)
      }
    });
  } catch (error) {
    console.error('Error fetching commission adjustments:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
};

import 'dotenv/config';
import request from 'supertest';
import app from '../app';
import { PrismaClient } from '@prisma/client';

jest.setTimeout(60000);

const prisma = new PrismaClient();
const RUN_ID = Date.now();
const TEST_EMAIL_DOMAIN = `@p2-${RUN_ID}.test`;

describe('ZAARV V1 Phase 2: Financial Management Suite', () => {
  let adminUserId: string;
  let adminToken: string;
  let seller1UserId: string;
  let seller1Token: string;
  let seller2UserId: string;
  let seller2Token: string;
  let customerUserId: string;
  let customerToken: string;
  let masterOrderId: string;
  let sellerOrderId: string;

  beforeAll(async () => {
    // 1. Create Admin
    const adminRes = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Admin', lastName: 'P2',
      email: `admin${TEST_EMAIL_DOMAIN}`, password: 'Password123!', role: 'CUSTOMER'
    });
    adminUserId = adminRes.body.data.user.id;
    adminToken = adminRes.body.data.token;
    await prisma.user.update({ where: { id: adminUserId }, data: { role: 'ADMIN' } });

    // 2. Create Seller 1
    const seller1Res = await request(app).post('/api/v1/auth/register').send({
      firstName: 'SellerOne', lastName: 'P2',
      email: `seller1${TEST_EMAIL_DOMAIN}`, password: 'Password123!', role: 'SELLER'
    });
    seller1UserId = seller1Res.body.data.user.id;
    seller1Token = seller1Res.body.data.token;

    // 3. Create Seller 2
    const seller2Res = await request(app).post('/api/v1/auth/register').send({
      firstName: 'SellerTwo', lastName: 'P2',
      email: `seller2${TEST_EMAIL_DOMAIN}`, password: 'Password123!', role: 'SELLER'
    });
    seller2UserId = seller2Res.body.data.user.id;
    seller2Token = seller2Res.body.data.token;

    // 4. Create Customer
    const custRes = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Customer', lastName: 'P2',
      email: `customer${TEST_EMAIL_DOMAIN}`, password: 'Password123!', role: 'CUSTOMER'
    });
    customerUserId = custRes.body.data.user.id;
    customerToken = custRes.body.data.token;

    // 5. Seed an order for refund testing
    const mOrder = await prisma.masterOrder.create({
      data: {
        customerId: customerUserId,
        totalAmountCents: 10000, // $100.00
        paymentStatus: 'PAID',
        paymentMethod: 'COD'
      }
    });
    masterOrderId = mOrder.id;

    const sOrder = await prisma.sellerOrder.create({
      data: {
        masterOrderId: mOrder.id,
        sellerId: seller1UserId,
        subtotalCents: 10000,
        commissionCents: 500,
        status: 'PAID'
      }
    });
    sellerOrderId = sOrder.id;

    // Seed initial balance for seller1: $100.00 (10000 cents)
    await prisma.sellerLedger.create({
      data: {
        sellerId: seller1UserId,
        amountCents: 10000,
        transactionType: 'SALE',
        referenceId: sOrder.id
      }
    });

    // Seed initial balance for seller2: $50.00 (5000 cents)
    await prisma.sellerLedger.create({
      data: {
        sellerId: seller2UserId,
        amountCents: 5000,
        transactionType: 'SALE',
        referenceId: 'init-seller2'
      }
    });
  });

  afterAll(async () => {
    try {
      await prisma.refundRecord.deleteMany({ where: { sellerId: { in: [seller1UserId, seller2UserId] } } });
      await prisma.commissionAdjustment.deleteMany({ where: { sellerId: { in: [seller1UserId, seller2UserId] } } });
      await prisma.sellerLedger.deleteMany({ where: { seller: { email: { contains: TEST_EMAIL_DOMAIN } } } });
      await prisma.payout.deleteMany({ where: { seller: { email: { contains: TEST_EMAIL_DOMAIN } } } });
      await prisma.sellerOrder.deleteMany({ where: { seller: { email: { contains: TEST_EMAIL_DOMAIN } } } });
      await prisma.masterOrder.deleteMany({ where: { customer: { email: { contains: TEST_EMAIL_DOMAIN } } } });
      await prisma.store.deleteMany({ where: { seller: { email: { contains: TEST_EMAIL_DOMAIN } } } });
      await prisma.user.deleteMany({ where: { email: { contains: TEST_EMAIL_DOMAIN } } });
    } catch (_) {
      // Best-effort cleanup
    }
    await prisma.$disconnect();
  });

  // =========================================================================
  // 1. ADMIN AUTHORIZATION & SELLER OWNERSHIP ENFORCEMENT
  // =========================================================================
  describe('1. Role Authorization & Ownership Isolation', () => {
    it('1.1 Non-admin (SELLER) cannot create direct payouts (403 Forbidden)', async () => {
      const res = await request(app)
        .post('/api/v1/seller/payouts')
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ sellerId: seller1UserId, amountCents: 1000 });

      expect(res.status).toBe(403);
    });

    it('1.2 Non-admin (SELLER) cannot review payouts (403 Forbidden)', async () => {
      const res = await request(app)
        .patch('/api/v1/seller/payouts/dummy-id/status')
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ status: 'APPROVED' });

      expect(res.status).toBe(403);
    });

    it('1.3 Non-admin (SELLER) cannot record manual refunds (403 Forbidden)', async () => {
      const res = await request(app)
        .post('/api/v1/seller/refunds')
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ masterOrderId, amountCents: 1000, reason: 'Test' });

      expect(res.status).toBe(403);
    });

    it('1.4 Non-admin (SELLER) cannot create commission adjustments (403 Forbidden)', async () => {
      const res = await request(app)
        .post('/api/v1/seller/commission-adjustments')
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ sellerId: seller1UserId, amountCents: 500, reason: 'Test' });

      expect(res.status).toBe(403);
    });

    it('1.5 Seller ledger strictly isolates records to the authenticated seller', async () => {
      const res = await request(app)
        .get('/api/v1/seller/ledger')
        .set('Authorization', `Bearer ${seller1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const entries = res.body.data.entries;
      // All entries must belong to seller1
      entries.forEach((entry: any) => {
        expect(entry.sellerId).toBe(seller1UserId);
        expect(entry.sellerId).not.toBe(seller2UserId);
      });
    });
  });

  // =========================================================================
  // 2. SELLER PAYOUT LIFECYCLE (Request -> Review -> Reversal/Completion)
  // =========================================================================
  describe('2. Seller Payout Lifecycle & Concurrency Protection', () => {
    let pendingPayoutId: string;

    it('2.1 Seller requests payout: balance is debited and status is PENDING', async () => {
      // Seller1 has 10000 cents balance. Request 3000 cents payout.
      const res = await request(app)
        .post('/api/v1/seller/payout-request')
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ amountCents: 3000 });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('PENDING');
      expect(res.body.data.amountCents).toBe(3000);
      pendingPayoutId = res.body.data.id;

      // Verify seller1's available balance is now 7000 cents (10000 - 3000)
      const ledgerRes = await request(app)
        .get('/api/v1/seller/ledger')
        .set('Authorization', `Bearer ${seller1Token}`);

      expect(ledgerRes.body.data.summary.availableBalanceCents).toBe(7000);
    });

    it('2.2 Payout rejection: funds are credited back to seller balance via PAYOUT_REVERSAL', async () => {
      // Admin rejects the pending payout request
      const res = await request(app)
        .patch(`/api/v1/seller/payouts/${pendingPayoutId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'REJECTED',
          adminNote: 'Bank routing number missing in store profile'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('REJECTED');

      // Verify seller1's balance is refunded back to 10000 cents
      const ledgerRes = await request(app)
        .get('/api/v1/seller/ledger')
        .set('Authorization', `Bearer ${seller1Token}`);

      expect(ledgerRes.body.data.summary.availableBalanceCents).toBe(10000);

      // Verify ledger has a PAYOUT_REVERSAL entry
      const reversalEntry = ledgerRes.body.data.entries.find((e: any) => e.transactionType === 'PAYOUT_REVERSAL');
      expect(reversalEntry).toBeDefined();
      expect(reversalEntry.amountCents).toBe(3000);
    });

    it('2.3 Payout approval & completion: status updates with provider reference', async () => {
      // Seller1 requests 2000 cents payout
      const reqRes = await request(app)
        .post('/api/v1/seller/payout-request')
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ amountCents: 2000 });

      const newPayoutId = reqRes.body.data.id;

      // Admin approves and completes the payout
      const reviewRes = await request(app)
        .patch(`/api/v1/seller/payouts/${newPayoutId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'COMPLETED',
          providerRef: 'WIRE-CONFIRMATION-98231',
          adminNote: 'Disbursed via automated wire'
        });

      expect(reviewRes.status).toBe(200);
      expect(reviewRes.body.data.status).toBe('COMPLETED');
      expect(reviewRes.body.data.providerRef).toBe('WIRE-CONFIRMATION-98231');

      // Seller balance remains 8000 cents (10000 - 2000)
      const ledgerRes = await request(app)
        .get('/api/v1/seller/ledger')
        .set('Authorization', `Bearer ${seller1Token}`);

      expect(ledgerRes.body.data.summary.availableBalanceCents).toBe(8000);
    });

    it('2.4 Seller payout request exceeding available balance is rejected (400)', async () => {
      // Seller1 balance is 8000 cents. Request 15000 cents.
      const res = await request(app)
        .post('/api/v1/seller/payout-request')
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ amountCents: 15000 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('available balance is only 8000 cents');
    });

    it('2.5 Finalized payout cannot be modified again (400)', async () => {
      const res = await request(app)
        .patch(`/api/v1/seller/payouts/${pendingPayoutId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'APPROVED' });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('already been finalized');
    });
  });

  // =========================================================================
  // 3. MANUAL REFUND RECORDS & OVER-REFUND PREVENTION
  // =========================================================================
  describe('3. Manual Refund Records', () => {
    it('3.1 Admin records manual refund: creates RefundRecord and debits seller ledger', async () => {
      // Refund $20.00 (2000 cents) from masterOrderId (total was 10000)
      const res = await request(app)
        .post('/api/v1/seller/refunds')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          masterOrderId,
          sellerOrderId,
          amountCents: 2000,
          reason: 'Customer reported damaged item in transit',
          isDeductedFromSeller: true,
          notes: 'Customer accepted partial refund'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('RECORDED');
      expect(res.body.data.amountCents).toBe(2000);

      // Verify seller1 balance is debited by 2000: 8000 - 2000 = 6000 cents
      const ledgerRes = await request(app)
        .get('/api/v1/seller/ledger')
        .set('Authorization', `Bearer ${seller1Token}`);

      expect(ledgerRes.body.data.summary.availableBalanceCents).toBe(6000);
      const refundLedger = ledgerRes.body.data.entries.find((e: any) => e.transactionType === 'REFUND');
      expect(refundLedger).toBeDefined();
      expect(refundLedger.amountCents).toBe(-2000);
    });

    it('3.2 Duplicate / Over-refund is prevented (cannot refund more than order total)', async () => {
      // Order total is 10000 cents. Already refunded 2000 cents.
      // Attempting to refund 9000 cents (total 11000 > 10000) must be rejected.
      const res = await request(app)
        .post('/api/v1/seller/refunds')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          masterOrderId,
          sellerOrderId,
          amountCents: 9000,
          reason: 'Excess refund attempt'
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('Total refunds cannot exceed the order total of 10000 cents');
    });

    it('3.3 Admin can view list of refund records', async () => {
      const res = await request(app)
        .get(`/api/v1/seller/refunds?masterOrderId=${masterOrderId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.meta.totalRefundedCents).toBe(2000);
    });
  });

  // =========================================================================
  // 4. COMMISSION ADJUSTMENTS (Credits & Debits)
  // =========================================================================
  describe('4. Commission Adjustments', () => {
    it('4.1 Positive commission adjustment credits seller balance (Rebate)', async () => {
      // Seller1 balance is 6000 cents. Credit 1500 cents rebate.
      const res = await request(app)
        .post('/api/v1/seller/commission-adjustments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          sellerId: seller1UserId,
          amountCents: 1500,
          reason: 'Promotional commission fee waiver',
          referenceNote: 'Ticket #PROMO-123'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.amountCents).toBe(1500);

      // Verify seller1 balance is now 7500 cents (6000 + 1500)
      const ledgerRes = await request(app)
        .get('/api/v1/seller/ledger')
        .set('Authorization', `Bearer ${seller1Token}`);

      expect(ledgerRes.body.data.summary.availableBalanceCents).toBe(7500);
    });

    it('4.2 Negative commission adjustment debits seller balance (Fee)', async () => {
      // Seller1 balance is 7500 cents. Debit 500 cents fee.
      const res = await request(app)
        .post('/api/v1/seller/commission-adjustments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          sellerId: seller1UserId,
          amountCents: -500,
          reason: 'Manual listing fee correction',
          referenceNote: 'Audit fix'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.amountCents).toBe(-500);

      // Verify seller1 balance is now 7000 cents (7500 - 500)
      const ledgerRes = await request(app)
        .get('/api/v1/seller/ledger')
        .set('Authorization', `Bearer ${seller1Token}`);

      expect(ledgerRes.body.data.summary.availableBalanceCents).toBe(7000);
    });

    it('4.3 Negative adjustment exceeding seller balance is rejected (Overdraft prevention)', async () => {
      // Seller1 balance is 7000 cents. Attempt debit of 99999 cents.
      const res = await request(app)
        .post('/api/v1/seller/commission-adjustments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          sellerId: seller1UserId,
          amountCents: -99999,
          reason: 'Huge penalty fee'
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('exceeds seller balance of 7000 cents');
    });

    it('4.4 Zero amount adjustment is rejected (400)', async () => {
      const res = await request(app)
        .post('/api/v1/seller/commission-adjustments')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          sellerId: seller1UserId,
          amountCents: 0,
          reason: 'Invalid zero'
        });

      expect(res.status).toBe(400);
    });

    it('4.5 Admin can retrieve list of commission adjustments', async () => {
      const res = await request(app)
        .get(`/api/v1/seller/commission-adjustments?sellerId=${seller1UserId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(2);
    });
  });

  // =========================================================================
  // 5. CONCURRENT PAYOUT PROTECTION & INTEGRITY
  // =========================================================================
  describe('5. Concurrent Payout Protection', () => {
    it('5.1 Two simultaneous seller payout requests cannot overdraft balance', async () => {
      // Seller2 initial balance: 5000 cents.
      // Launch two concurrent payout requests for 3000 cents each (total 6000 > 5000).
      const req1 = request(app)
        .post('/api/v1/seller/payout-request')
        .set('Authorization', `Bearer ${seller2Token}`)
        .send({ amountCents: 3000 });

      const req2 = request(app)
        .post('/api/v1/seller/payout-request')
        .set('Authorization', `Bearer ${seller2Token}`)
        .send({ amountCents: 3000 });

      const [res1, res2] = await Promise.all([req1, req2]);
      const statusCodes = [res1.status, res2.status].sort();

      // Exactly one must succeed (201) and one must be rejected (400)
      expect(statusCodes).toEqual([201, 400]);

      // Seller2 balance must be exactly 2000 cents (5000 - 3000)
      const ledgerRes = await request(app)
        .get('/api/v1/seller/ledger')
        .set('Authorization', `Bearer ${seller2Token}`);

      expect(ledgerRes.body.data.summary.availableBalanceCents).toBe(2000);
    });
  });
});

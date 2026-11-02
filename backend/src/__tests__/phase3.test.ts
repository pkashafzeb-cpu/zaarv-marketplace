import 'dotenv/config';
import request from 'supertest';
import app from '../app';
import { PrismaClient } from '@prisma/client';

jest.setTimeout(60000);

const prisma = new PrismaClient();
const RUN_ID = Date.now();
const TEST_EMAIL_DOMAIN = `@p3-${RUN_ID}.test`;

describe('ZAARV V1 Phase 3: Missing Seller Functionality Suite', () => {
  let adminUserId: string;
  let adminToken: string;
  let seller1UserId: string;
  let seller1Token: string;
  let seller2UserId: string;
  let seller2Token: string;
  let customerUserId: string;
  let customerToken: string;

  beforeAll(async () => {
    // 1. Create Admin
    const adminRes = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Admin', lastName: 'P3',
      email: `admin${TEST_EMAIL_DOMAIN}`, password: 'Password123!', role: 'CUSTOMER'
    });
    adminUserId = adminRes.body.data.user.id;
    adminToken = adminRes.body.data.token;
    await prisma.user.update({ where: { id: adminUserId }, data: { role: 'ADMIN' } });

    // 2. Create Seller 1
    const seller1Res = await request(app).post('/api/v1/auth/register').send({
      firstName: 'SellerOne', lastName: 'P3',
      email: `seller1${TEST_EMAIL_DOMAIN}`, password: 'Password123!', role: 'SELLER'
    });
    seller1UserId = seller1Res.body.data.user.id;
    seller1Token = seller1Res.body.data.token;

    // 3. Create Seller 2
    const seller2Res = await request(app).post('/api/v1/auth/register').send({
      firstName: 'SellerTwo', lastName: 'P3',
      email: `seller2${TEST_EMAIL_DOMAIN}`, password: 'Password123!', role: 'SELLER'
    });
    seller2UserId = seller2Res.body.data.user.id;
    seller2Token = seller2Res.body.data.token;

    // 4. Create Customer
    const custRes = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Customer', lastName: 'P3',
      email: `customer${TEST_EMAIL_DOMAIN}`, password: 'Password123!', role: 'CUSTOMER'
    });
    customerUserId = custRes.body.data.user.id;
    customerToken = custRes.body.data.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // ==========================================
  // TASK 3.1: SELLER PAYOUT HISTORY
  // ==========================================
  describe('Task 3.1 — Seller Payout History', () => {
    it('should allow seller to request a payout and see it in their payout history', async () => {
      // 1. Seed Seller 1 with funds in ledger
      await prisma.sellerLedger.create({
        data: {
          sellerId: seller1UserId,
          amountCents: 50000,
          transactionType: 'ORDER_EARNING'
        }
      });

      // 2. Seller 1 requests payout of 10000 cents ($100.00)
      const reqRes = await request(app)
        .post('/api/v1/seller/payout-request')
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ amountCents: 10000 });

      expect(reqRes.status).toBe(201);
      expect(reqRes.body.success).toBe(true);

      // 3. Seed a COMPLETED and a REJECTED payout for Seller 1 to test metrics
      await prisma.payout.create({
        data: {
          sellerId: seller1UserId,
          amountCents: 15000,
          status: 'COMPLETED',
          providerRef: 'BANK_TX_98765',
          adminNote: 'Wire transfer completed'
        }
      });

      await prisma.payout.create({
        data: {
          sellerId: seller1UserId,
          amountCents: 5000,
          status: 'REJECTED',
          adminNote: 'Invalid IBAN'
        }
      });

      // 4. Also create a payout for Seller 2 to verify isolation
      await prisma.payout.create({
        data: {
          sellerId: seller2UserId,
          amountCents: 99999,
          status: 'PENDING'
        }
      });

      // 5. Fetch Seller 1's payout history
      const historyRes = await request(app)
        .get('/api/v1/seller/my-payouts')
        .set('Authorization', `Bearer ${seller1Token}`);

      expect(historyRes.status).toBe(200);
      expect(historyRes.body.success).toBe(true);
      expect(historyRes.body.data.payouts).toBeInstanceOf(Array);
      expect(historyRes.body.data.payouts.length).toBe(3);

      // Verify summary totals
      const summary = historyRes.body.data.summary;
      expect(summary.totalRequestedCents).toBe(30000); // 10000 + 15000 + 5000
      expect(summary.completedTotalCents).toBe(15000);
      expect(summary.rejectedTotalCents).toBe(5000);
      expect(summary.pendingTotalCents).toBe(10000);

      // Verify admin notes and providerRef are returned
      const completed = historyRes.body.data.payouts.find((p: any) => p.status === 'COMPLETED');
      expect(completed.providerRef).toBe('BANK_TX_98765');
      expect(completed.adminNote).toBe('Wire transfer completed');
    });

    it('should filter payout history by status', async () => {
      const res = await request(app)
        .get('/api/v1/seller/my-payouts?status=COMPLETED')
        .set('Authorization', `Bearer ${seller1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.payouts.length).toBe(1);
      expect(res.body.data.payouts[0].status).toBe('COMPLETED');
    });

    it('should enforce seller isolation — Seller 1 cannot view Seller 2 payouts', async () => {
      const res = await request(app)
        .get('/api/v1/seller/my-payouts')
        .set('Authorization', `Bearer ${seller1Token}`);

      expect(res.status).toBe(200);
      const seller2Payouts = res.body.data.payouts.filter((p: any) => p.sellerId === seller2UserId);
      expect(seller2Payouts.length).toBe(0);
    });

    it('should reject unauthenticated and non-seller requests to payout history', async () => {
      const unauth = await request(app).get('/api/v1/seller/my-payouts');
      expect(unauth.status).toBe(401);

      const customerAttempt = await request(app)
        .get('/api/v1/seller/my-payouts')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(customerAttempt.status).toBe(403);
    });
  });

  // ==========================================
  // TASK 3.2: SELLER SHIPPING PROFILES
  // ==========================================
  describe('Task 3.2 — Seller Shipping Profiles', () => {
    let profile1Id: string;
    let profile2Id: string;

    it('should create a valid shipping profile with rates and carrier details', async () => {
      const res = await request(app)
        .post('/api/v1/seller/shipping-profiles')
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({
          name: 'TCS Express Courier',
          processingTime: '1-2 business days',
          domesticCarrier: 'TCS',
          domesticCostCents: 350,
          expressCostCents: 700,
          freeShipping: false,
          isDefault: true
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('TCS Express Courier');
      expect(res.body.data.domesticCostCents).toBe(350);
      expect(res.body.data.isDefault).toBe(true);
      profile1Id = res.body.data.id;
    });

    it('should set cost to 0 when free shipping is true and reset previous default', async () => {
      const res = await request(app)
        .post('/api/v1/seller/shipping-profiles')
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({
          name: 'Free Shipping Special',
          processingTime: '3-4 business days',
          domesticCarrier: 'Leopard',
          domesticCostCents: 800,
          freeShipping: true,
          isDefault: true
        });

      expect(res.status).toBe(201);
      expect(res.body.data.freeShipping).toBe(true);
      expect(res.body.data.domesticCostCents).toBe(0);
      expect(res.body.data.isDefault).toBe(true);
      profile2Id = res.body.data.id;

      // Verify profile1 is no longer default
      const p1 = await prisma.shippingProfile.findUnique({ where: { id: profile1Id } });
      expect(p1?.isDefault).toBe(false);
    });

    it('should reject profile creation when name is missing', async () => {
      const res = await request(app)
        .post('/api/v1/seller/shipping-profiles')
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ domesticCostCents: 500 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/name is required/i);
    });

    it('should prevent Seller 2 from modifying or deleting Seller 1 profile', async () => {
      const editRes = await request(app)
        .post('/api/v1/seller/shipping-profiles')
        .set('Authorization', `Bearer ${seller2Token}`)
        .send({ id: profile1Id, name: 'Hacked Profile' });
      expect(editRes.status).toBe(403);

      const delRes = await request(app)
        .delete(`/api/v1/seller/shipping-profiles/${profile1Id}`)
        .set('Authorization', `Bearer ${seller2Token}`);
      expect(delRes.status).toBe(403);
    });

    it('should connect shipping profile to checkout calculation', async () => {
      // 1. Approve KYC for Seller 1
      await prisma.kYCVerification.upsert({
        where: { sellerId: seller1UserId },
        update: { status: 'APPROVED' },
        create: {
          sellerId: seller1UserId,
          fullName: 'Seller One',
          cnicFrontUrl: '/uploads/kyc/front.pdf',
          cnicBackUrl: '/uploads/kyc/back.pdf',
          status: 'APPROVED'
        }
      });

      // 2. Create category
      const category = await prisma.category.create({
        data: { name: `Cat P3 Shipping ${RUN_ID}` }
      });

      // 3. Create product linked to profile 1 (domesticCostCents = 350)
      const product = await prisma.product.create({
        data: {
          title: `Shipping Test Item ${RUN_ID}`,
          description: 'Product for shipping rate verification',
          priceCents: 2500,
          stock: 20,
          status: 'PUBLISHED',
          sellerId: seller1UserId,
          categoryId: category.id,
          shippingProfileId: profile1Id
        }
      });

      // 4. Put product into customer's cart
      const cart = await prisma.cart.upsert({
        where: { customerId: customerUserId },
        update: {},
        create: { customerId: customerUserId }
      });
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
      await prisma.cartItem.create({
        data: { cartId: cart.id, productId: product.id, quantity: 1 }
      });

      // 5. Checkout
      const checkoutRes = await request(app)
        .post('/api/v1/checkout')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          paymentMethod: 'COD',
          shippingAddress: { street: '123 Street', city: 'Karachi', zipCode: '75500', country: 'PK' }
        });

      expect(checkoutRes.status).toBe(201);
      expect(checkoutRes.body.success).toBe(true);
      // Shipping amount should match the profile rate: 350 cents
      expect(checkoutRes.body.data.masterOrder.shippingAmountCents).toBe(350);
    });

    it('should delete shipping profile safely and unassign from products', async () => {
      const res = await request(app)
        .delete(`/api/v1/seller/shipping-profiles/${profile2Id}`)
        .set('Authorization', `Bearer ${seller1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // ==========================================
  // TASK 3.3: SELLER RETURN PROFILES
  // ==========================================
  describe('Task 3.3 — Seller Return Profiles', () => {
    let returnProfileId: string;
    let productId: string;

    it('should create and configure a return profile with conditions and return window', async () => {
      const res = await request(app)
        .post('/api/v1/seller/return-profiles')
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({
          name: '14-Day Buyer Paid Returns',
          acceptReturns: true,
          returnWindowDays: 14,
          returnShippingPaidBy: 'BUYER',
          refundMethod: 'MONEY_BACK',
          policyDetails: 'Items must be unused and in original packaging with tags attached.',
          isDefault: true
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('14-Day Buyer Paid Returns');
      expect(res.body.data.returnWindowDays).toBe(14);
      expect(res.body.data.returnShippingPaidBy).toBe('BUYER');
      expect(res.body.data.refundMethod).toBe('MONEY_BACK');
      expect(res.body.data.isDefault).toBe(true);
      returnProfileId = res.body.data.id;
    });

    it('should display applicable shipping and return policies on public product details', async () => {
      const category = await prisma.category.create({
        data: { name: `Cat Return ${RUN_ID}` }
      });

      const product = await prisma.product.create({
        data: {
          title: `Return Policy Item ${RUN_ID}`,
          description: 'A product with return profile',
          priceCents: 5000,
          stock: 5,
          status: 'PUBLISHED',
          sellerId: seller1UserId,
          categoryId: category.id,
          returnProfileId
        }
      });
      productId = product.id;

      const res = await request(app).get(`/api/v1/catalog/products/${productId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.returnProfile).toBeDefined();
      expect(res.body.data.returnProfile.returnWindowDays).toBe(14);
      expect(res.body.data.returnProfile.refundMethod).toBe('MONEY_BACK');
      expect(res.body.data.returnProfile.policyDetails).toContain('original packaging');
    });

    it('should display default policies on seller public store page', async () => {
      const res = await request(app).get(`/api/v1/catalog/stores/${seller1UserId}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.defaultReturnProfile).toBeDefined();
      expect(res.body.data.defaultReturnProfile.name).toBe('14-Day Buyer Paid Returns');
    });

    it('should prevent Seller 2 from modifying or deleting Seller 1 return profile', async () => {
      const editRes = await request(app)
        .post('/api/v1/seller/return-profiles')
        .set('Authorization', `Bearer ${seller2Token}`)
        .send({ id: returnProfileId, name: 'Hacked Return Profile' });
      expect(editRes.status).toBe(403);

      const delRes = await request(app)
        .delete(`/api/v1/seller/return-profiles/${returnProfileId}`)
        .set('Authorization', `Bearer ${seller2Token}`);
      expect(delRes.status).toBe(403);
    });
  });

  // ==========================================
  // TASK 3.4: SELLER DISPUTE MANAGEMENT
  // ==========================================
  describe('Task 3.4 — Seller Dispute Responses', () => {
    let sellerOrderId: string;
    let disputeId: string;

    beforeAll(async () => {
      // Create a MasterOrder and SellerOrder for Seller 1
      const masterOrder = await prisma.masterOrder.create({
        data: {
          customerId: customerUserId,
          totalAmountCents: 4500,
          paymentMethod: 'COD',
          paymentStatus: 'PAID'
        }
      });

      const sellerOrder = await prisma.sellerOrder.create({
        data: {
          masterOrderId: masterOrder.id,
          sellerId: seller1UserId,
          subtotalCents: 4500,
          commissionCents: 225,
          status: 'DELIVERED'
        }
      });
      sellerOrderId = sellerOrder.id;

      // Customer opens a dispute
      const disputeRes = await request(app)
        .post('/api/v1/disputes')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          sellerOrderId,
          reason: 'Item arrived with a broken seam.',
          evidenceUrl: '/uploads/evidence/broken_seam.jpg'
        });

      expect(disputeRes.status).toBe(201);
      disputeId = disputeRes.body.data.id;
    });

    it('should list disputes for the authenticated seller with privacy-masked customer email', async () => {
      const res = await request(app)
        .get('/api/v1/disputes/seller')
        .set('Authorization', `Bearer ${seller1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.disputes.length).toBeGreaterThanOrEqual(1);

      const dispute = res.body.data.disputes.find((d: any) => d.id === disputeId);
      expect(dispute).toBeDefined();
      expect(dispute.reason).toBe('Item arrived with a broken seam.');
      // Customer first name is visible, but email is masked
      const customer = dispute.sellerOrder.masterOrder.customer;
      expect(customer.firstName).toBe('Customer');
      expect(customer.maskedEmail).toMatch(/^cu\*\*\*@/);
    });

    it('should allow seller to submit response explanation and evidence', async () => {
      const res = await request(app)
        .post('/api/v1/disputes/respond')
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({
          disputeId,
          sellerResponse: 'We have dispatched a free replacement unit via express courier.',
          sellerEvidenceUrl: '/uploads/evidence/courier_receipt.pdf'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.sellerResponse).toContain('free replacement unit');
      expect(res.body.data.sellerEvidenceUrl).toBe('/uploads/evidence/courier_receipt.pdf');
      expect(res.body.data.status).toBe('PENDING_CUSTOMER');
    });

    it('should reject response submission with empty response message', async () => {
      const res = await request(app)
        .post('/api/v1/disputes/respond')
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ disputeId, sellerResponse: '   ' });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/response message is required/i);
    });

    it('should prevent Seller 2 from viewing or responding to Seller 1 dispute', async () => {
      // Seller 2 listing should not contain Seller 1 dispute
      const listRes = await request(app)
        .get('/api/v1/disputes/seller')
        .set('Authorization', `Bearer ${seller2Token}`);

      expect(listRes.status).toBe(200);
      const dispute = listRes.body.data.disputes.find((d: any) => d.id === disputeId);
      expect(dispute).toBeUndefined();

      // Seller 2 response attempt should be blocked with 403
      const respondRes = await request(app)
        .post('/api/v1/disputes/respond')
        .set('Authorization', `Bearer ${seller2Token}`)
        .send({ disputeId, sellerResponse: 'Intruder response' });

      expect(respondRes.status).toBe(403);
    });

    it('should prevent seller from resolving their own dispute (only ADMIN can resolve)', async () => {
      const sellerResolveAttempt = await request(app)
        .patch(`/api/v1/disputes/${disputeId}/resolve`)
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ status: 'RESOLVED' });

      // Seller is blocked by requireRole(['ADMIN'])
      expect(sellerResolveAttempt.status).toBe(403);

      // Admin resolves the dispute
      const adminResolve = await request(app)
        .patch(`/api/v1/disputes/${disputeId}/resolve`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'RESOLVED' });

      expect(adminResolve.status).toBe(200);
      expect(adminResolve.body.data.status).toBe('RESOLVED');
    });

    it('should prevent seller from responding to an already RESOLVED dispute', async () => {
      const res = await request(app)
        .post('/api/v1/disputes/respond')
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ disputeId, sellerResponse: 'Trying to respond after resolved' });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already RESOLVED/i);
    });
  });
});

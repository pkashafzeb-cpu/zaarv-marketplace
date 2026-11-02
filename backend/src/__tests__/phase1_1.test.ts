import 'dotenv/config';
import request from 'supertest';
import app from '../app';
import { PrismaClient } from '@prisma/client';
import { generateToken, resolveJwtSecret, _JWT_EXPIRES_IN_FOR_TESTING } from '../utils/jwt.util';
import jwt from 'jsonwebtoken';

jest.setTimeout(60000);

const prisma = new PrismaClient();
const RUN_ID = Date.now();
const TEST_EMAIL_DOMAIN = `@p11-${RUN_ID}.test`;

describe('ZAARV V1 Phase 1.1: Audit Corrections', () => {
  let adminUserId: string;
  let adminToken: string;
  let sellerUserId: string;
  let sellerToken: string;
  let seller2UserId: string;
  let seller2Token: string;
  let customerUserId: string;
  let customerToken: string;
  let categoryId: string;

  const testCnicFrontFile = `front-${RUN_ID}.png`;
  const testCnicBackFile = `back-${RUN_ID}.png`;
  const testUtilityBillFile = `bill-${RUN_ID}.pdf`;

  beforeAll(async () => {
    // 1. Create Admin
    const adminRes = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Admin', lastName: 'P11',
      email: `admin${TEST_EMAIL_DOMAIN}`, password: 'Password123!', role: 'CUSTOMER'
    });
    adminUserId = adminRes.body.data.user.id;
    adminToken = adminRes.body.data.token;
    await prisma.user.update({ where: { id: adminUserId }, data: { role: 'ADMIN' } });

    // 2. Create Seller 1
    const sellerRes = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Seller1', lastName: 'P11',
      email: `seller1${TEST_EMAIL_DOMAIN}`, password: 'Password123!', role: 'SELLER'
    });
    sellerUserId = sellerRes.body.data.user.id;
    sellerToken = sellerRes.body.data.token;

    // 3. Create Seller 2
    const seller2Res = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Seller2', lastName: 'P11',
      email: `seller2${TEST_EMAIL_DOMAIN}`, password: 'Password123!', role: 'SELLER'
    });
    seller2UserId = seller2Res.body.data.user.id;
    seller2Token = seller2Res.body.data.token;

    // 4. Create Customer
    const custRes = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Customer', lastName: 'P11',
      email: `customer${TEST_EMAIL_DOMAIN}`, password: 'Password123!', role: 'CUSTOMER'
    });
    customerUserId = custRes.body.data.user.id;
    customerToken = custRes.body.data.token;

    // 5. Category
    const existingCategory = await prisma.category.findFirst();
    if (existingCategory) {
      categoryId = existingCategory.id;
    } else {
      const cat = await prisma.category.create({ data: { name: 'P11 Category', slug: `p11-cat-${RUN_ID}` } });
      categoryId = cat.id;
    }

    // 6. Setup KYC record for seller1 with all 3 files
    await prisma.kYCVerification.upsert({
      where: { sellerId: sellerUserId },
      update: {
        cnicFrontUrl: `/uploads/kyc/${testCnicFrontFile}`,
        cnicBackUrl: `/uploads/kyc/${testCnicBackFile}`,
        utilityBillUrl: `/uploads/kyc/${testUtilityBillFile}`,
        status: 'PENDING'
      },
      create: {
        sellerId: sellerUserId,
        cnicFrontUrl: `/uploads/kyc/${testCnicFrontFile}`,
        cnicBackUrl: `/uploads/kyc/${testCnicBackFile}`,
        utilityBillUrl: `/uploads/kyc/${testUtilityBillFile}`,
        status: 'PENDING'
      }
    });

    // 7. Seed Orders for Task 2
    // Paid COD order with multi-seller split: seller1=5000, seller2=3000
    const masterOrder1 = await prisma.masterOrder.create({
      data: {
        customerId: customerUserId,
        totalAmountCents: 8000,
        paymentStatus: 'PAID',
        paymentMethod: 'COD'
      }
    });

    await prisma.sellerOrder.create({
      data: {
        masterOrderId: masterOrder1.id,
        sellerId: sellerUserId,
        subtotalCents: 5000,
        commissionCents: 250,
        status: 'PAID'
      }
    });

    await prisma.sellerOrder.create({
      data: {
        masterOrderId: masterOrder1.id,
        sellerId: seller2UserId,
        subtotalCents: 3000,
        commissionCents: 150,
        status: 'PAID'
      }
    });

    // Credit seller ledgers for the paid order
    await prisma.sellerLedger.create({
      data: {
        sellerId: sellerUserId,
        amountCents: 4750, // 5000 - 250
        transactionType: 'SALE',
        referenceId: masterOrder1.id
      }
    });

    await prisma.sellerLedger.create({
      data: {
        sellerId: seller2UserId,
        amountCents: 2850, // 3000 - 150
        transactionType: 'SALE',
        referenceId: masterOrder1.id
      }
    });

    // Cancelled Order: 10000 cents for seller1 (must NOT be counted in sales)
    const masterOrder2 = await prisma.masterOrder.create({
      data: {
        customerId: customerUserId,
        totalAmountCents: 10000,
        paymentStatus: 'CANCELLED',
        paymentMethod: 'COD'
      }
    });

    await prisma.sellerOrder.create({
      data: {
        masterOrderId: masterOrder2.id,
        sellerId: sellerUserId,
        subtotalCents: 10000,
        commissionCents: 500,
        status: 'CANCELLED'
      }
    });

    // Uncollected COD Order: 2000 cents for seller1 (PENDING_PAYMENT, must NOT be counted in realized sales)
    const masterOrder3 = await prisma.masterOrder.create({
      data: {
        customerId: customerUserId,
        totalAmountCents: 2000,
        paymentStatus: 'PENDING_PAYMENT',
        paymentMethod: 'COD'
      }
    });

    await prisma.sellerOrder.create({
      data: {
        masterOrderId: masterOrder3.id,
        sellerId: sellerUserId,
        subtotalCents: 2000,
        commissionCents: 100,
        status: 'PENDING_PAYMENT'
      }
    });
  });

  afterAll(async () => {
    try {
      await prisma.sellerLedger.deleteMany({ where: { seller: { email: { contains: TEST_EMAIL_DOMAIN } } } });
      await prisma.payout.deleteMany({ where: { seller: { email: { contains: TEST_EMAIL_DOMAIN } } } });
      await prisma.sellerOrder.deleteMany({ where: { seller: { email: { contains: TEST_EMAIL_DOMAIN } } } });
      await prisma.masterOrder.deleteMany({ where: { customer: { email: { contains: TEST_EMAIL_DOMAIN } } } });
      await prisma.kYCVerification.deleteMany({ where: { seller: { email: { contains: TEST_EMAIL_DOMAIN } } } });
      await prisma.store.deleteMany({ where: { seller: { email: { contains: TEST_EMAIL_DOMAIN } } } });
      await prisma.user.deleteMany({ where: { email: { contains: TEST_EMAIL_DOMAIN } } });
    } catch (_) {
      // Best-effort cleanup
    }
    await prisma.$disconnect();
  });

  // =========================================================================
  // TASK 1: JWT SECRET VALIDATION & SAFETY
  // =========================================================================
  describe('Task 1: JWT Secret Validation', () => {
    it('1.1 In production, missing JWT_SECRET throws a fatal startup error', () => {
      expect(() => {
        resolveJwtSecret('production', undefined);
      }).toThrow('FATAL: JWT_SECRET environment variable is required in production');

      expect(() => {
        resolveJwtSecret('production', '');
      }).toThrow('FATAL: JWT_SECRET environment variable is required in production');

      expect(() => {
        resolveJwtSecret('production', '   ');
      }).toThrow('FATAL: JWT_SECRET environment variable is required in production');
    });

    it('1.2 In production with a secret, it accepts and trims the secret safely', () => {
      const secret = resolveJwtSecret('production', '  my-secure-production-secret-999  ');
      expect(secret).toBe('my-secure-production-secret-999');
    });

    it('1.3 In non-production, fallback is permitted without crashing local/test environments', () => {
      const devSecret = resolveJwtSecret('development', undefined);
      expect(typeof devSecret).toBe('string');
      expect(devSecret.length).toBeGreaterThan(10);
      expect(devSecret).not.toContain('zaarv-local-dev-secret-key-12345'); // old insecure string replaced
    });

    it('1.4 Tokens contain valid expiration claim and respect JWT_EXPIRES_IN', () => {
      const token = generateToken({ userId: 'p11-test-user', role: 'CUSTOMER' });
      const decoded = jwt.decode(token) as any;
      expect(decoded).toBeTruthy();
      expect(typeof decoded.exp).toBe('number');
      const now = Math.floor(Date.now() / 1000);
      expect(decoded.exp).toBeGreaterThan(now);
    });

    it('1.5 Expired tokens are rejected by requireAuth with 401', async () => {
      const expiredToken = jwt.sign(
        { userId: adminUserId, role: 'ADMIN' },
        process.env.JWT_SECRET || 'zaarv-local-dev-secret-DO-NOT-USE-IN-PROD',
        { expiresIn: '-1s' }
      );

      const res = await request(app)
        .get('/api/v1/customer/profile')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(res.status).toBe(401);
      expect(res.body.error).toContain('Invalid token');
    });
  });

  // =========================================================================
  // TASK 2: DASHBOARD SALES CALCULATIONS & STATUS FILTERING
  // =========================================================================
  describe('Task 2: Dashboard Sales Status Filtering', () => {
    it('2.1 Seller dashboard calculates sales strictly from non-cancelled, paid orders', async () => {
      const res = await request(app)
        .get('/api/v1/seller/dashboard')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      // Seller1 has:
      // - 1 PAID order: 5000 cents
      // - 1 CANCELLED order: 10000 cents
      // - 1 PENDING_PAYMENT order: 2000 cents
      // totalSalesCents MUST be 5000 cents ($50.00)
      expect(res.body.data.totalSalesCents).toBe(5000);
    });

    it('2.2 Uncollected COD orders (PENDING_PAYMENT) are NOT counted in sales', async () => {
      const res = await request(app)
        .get('/api/v1/seller/dashboard')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      // If uncollected COD were included, it would be 7000+
      expect(res.body.data.totalSalesCents).not.toBe(7000);
      expect(res.body.data.totalSalesCents).toBe(5000);
    });

    it('2.3 Cancelled orders are excluded from seller total sales', async () => {
      const res = await request(app)
        .get('/api/v1/seller/dashboard')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      // If cancelled order was included, it would be >= 15000
      expect(res.body.data.totalSalesCents).toBeLessThan(15000);
    });

    it('2.4 Multi-seller MasterOrder partitions sales correctly without double-counting', async () => {
      // Seller 2 in the same MasterOrder
      const res2 = await request(app)
        .get('/api/v1/seller/dashboard')
        .set('Authorization', `Bearer ${seller2Token}`);

      expect(res2.status).toBe(200);
      // Seller2 only has their 3000 cents subtotal from the 8000 total master order
      expect(res2.body.data.totalSalesCents).toBe(3000);
    });

    it('2.5 Hourly breakdown chart excludes cancelled and pending orders', async () => {
      const res = await request(app)
        .get('/api/v1/seller/dashboard')
        .set('Authorization', `Bearer ${sellerToken}`);

      expect(res.status).toBe(200);
      const hourlyChart = res.body.data.hourlyChart;
      expect(Array.isArray(hourlyChart)).toBe(true);

      const totalChartSalesDollars = hourlyChart.reduce((sum: number, slot: any) => sum + slot.sales, 0);
      // Realized sales: $50 (5000 cents). Cancelled ($100) and pending ($20) must not appear.
      expect(totalChartSalesDollars).toBeLessThanOrEqual(50);
    });
  });

  // =========================================================================
  // TASK 3: PREVENT PAYOUTS EXCEEDING AVAILABLE BALANCE & CONCURRENCY
  // =========================================================================
  describe('Task 3: Payout Balance Guard & Concurrency Protection', () => {
    it('3.1 Valid payout within available balance succeeds and debits ledger', async () => {
      // Seller1 has ledger balance of 4750 cents
      const res = await request(app)
        .post('/api/v1/seller/payouts')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ sellerId: sellerUserId, amountCents: 1500, providerRef: 'BANK-TRANSFER-01' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.amountCents).toBe(1500);

      // Verify balance is reduced: 4750 - 1500 = 3250
      const balancesRes = await request(app)
        .get('/api/v1/seller/balances')
        .set('Authorization', `Bearer ${adminToken}`);

      const s1 = balancesRes.body.data.find((s: any) => s.id === sellerUserId);
      expect(s1.balanceCents).toBe(3250);
    });

    it('3.2 Payout exceeding available balance is rejected with clear error', async () => {
      // Seller1 balance is now 3250 cents. Attempt payout of 5000 cents.
      const res = await request(app)
        .post('/api/v1/seller/payouts')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ sellerId: sellerUserId, amountCents: 5000, providerRef: 'BANK-TRANSFER-OVER' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('Requested 5000 cents but seller only has 3250 cents available');
    });

    it('3.3 Payout with zero amount is rejected', async () => {
      const res = await request(app)
        .post('/api/v1/seller/payouts')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ sellerId: sellerUserId, amountCents: 0 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('positive amountCents');
    });

    it('3.4 Payout with negative amount is rejected', async () => {
      const res = await request(app)
        .post('/api/v1/seller/payouts')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ sellerId: sellerUserId, amountCents: -500 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toContain('positive amountCents');
    });

    it('3.5 Two concurrent payouts for the same balance: only one succeeds, overdraft prevented', async () => {
      // Seller2 has 2850 cents.
      // Launch two concurrent payout requests of 2000 cents each.
      // Total requested (4000) > available (2850).
      const p1 = request(app)
        .post('/api/v1/seller/payouts')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ sellerId: seller2UserId, amountCents: 2000, providerRef: 'CONCURRENT-1' });

      const p2 = request(app)
        .post('/api/v1/seller/payouts')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ sellerId: seller2UserId, amountCents: 2000, providerRef: 'CONCURRENT-2' });

      const [res1, res2] = await Promise.all([p1, p2]);
      const statusCodes = [res1.status, res2.status].sort();

      // Exactly one must succeed (201) and one must be rejected (400)
      expect(statusCodes).toEqual([201, 400]);

      // Verify final balance is never negative: 2850 - 2000 = 850
      const balancesRes = await request(app)
        .get('/api/v1/seller/balances')
        .set('Authorization', `Bearer ${adminToken}`);

      const s2 = balancesRes.body.data.find((s: any) => s.id === seller2UserId);
      expect(s2.balanceCents).toBe(850);
    });
  });

  // =========================================================================
  // TASK 4: KYC UTILITY BILL FILE RETRIEVAL & PERMISSIONS
  // =========================================================================
  describe('Task 4: KYC File Retrieval & Utility Bill Inclusion', () => {
    it('4.1 Utility bill file is found in KYC verification record (not 404 File not found)', async () => {
      const res = await request(app)
        .get(`/api/v1/kyc/file/${testUtilityBillFile}`)
        .set('Authorization', `Bearer ${sellerToken}`);

      // The record is found in DB, and since file does not physically exist on disk in test,
      // the controller reaches line 149 and returns "File not found on disk" (404).
      // Crucially, it does NOT return "File not found" (which happens when DB record is not found).
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('File not found on disk');
    });

    it('4.2 CNIC Front and CNIC Back files are also found in KYC record', async () => {
      const frontRes = await request(app)
        .get(`/api/v1/kyc/file/${testCnicFrontFile}`)
        .set('Authorization', `Bearer ${sellerToken}`);
      expect(frontRes.status).toBe(404);
      expect(frontRes.body.error).toBe('File not found on disk');

      const backRes = await request(app)
        .get(`/api/v1/kyc/file/${testCnicBackFile}`)
        .set('Authorization', `Bearer ${sellerToken}`);
      expect(backRes.status).toBe(404);
      expect(backRes.body.error).toBe('File not found on disk');
    });

    it('4.3 Unauthorized seller cannot access another seller\'s KYC utility bill', async () => {
      const res = await request(app)
        .get(`/api/v1/kyc/file/${testUtilityBillFile}`)
        .set('Authorization', `Bearer ${seller2Token}`);

      expect(res.status).toBe(403);
      expect(res.body.error).toContain('Forbidden');
    });

    it('4.4 Admin can access any seller\'s KYC utility bill', async () => {
      const res = await request(app)
        .get(`/api/v1/kyc/file/${testUtilityBillFile}`)
        .set('Authorization', `Bearer ${adminToken}`);

      // Admin passes auth check and reaches disk check
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('File not found on disk');
    });

    it('4.5 Unauthenticated request is rejected with 401', async () => {
      const res = await request(app)
        .get(`/api/v1/kyc/file/${testUtilityBillFile}`);

      expect(res.status).toBe(401);
    });
  });
});

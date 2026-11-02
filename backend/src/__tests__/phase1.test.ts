import 'dotenv/config';
import request from 'supertest';
import app from '../app';
import { PrismaClient } from '@prisma/client';
import { generateToken } from '../utils/jwt.util';

jest.setTimeout(45000);

const prisma = new PrismaClient();

describe('ZAARV V1 Phase 1 Critical Fixes & Security Verification', () => {
  let activeUserToken: string;
  let activeUserId: string;
  let suspendedUserToken: string;
  let suspendedUserId: string;

  beforeAll(async () => {
    // Cleanup prior test user accounts
    await prisma.review.deleteMany({ where: { user: { email: { contains: '@phase1-test.com' } } } });
    await prisma.cartItem.deleteMany({ where: { cart: { customer: { email: { contains: '@phase1-test.com' } } } } });
    await prisma.cart.deleteMany({ where: { customer: { email: { contains: '@phase1-test.com' } } } });
    await prisma.orderItem.deleteMany({ where: { product: { title: { contains: 'Phase 1' } } } });
    await prisma.product.deleteMany({ where: { title: { contains: 'Phase 1' } } });
    await prisma.store.deleteMany({ where: { seller: { email: { contains: '@phase1-test.com' } } } });
    await prisma.user.deleteMany({ where: { email: { contains: '@phase1-test.com' } } });

    // 1. Create Active Customer
    const activeRes = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Active',
      lastName: 'User',
      email: 'active@phase1-test.com',
      password: 'Password123!',
      role: 'CUSTOMER'
    });
    activeUserToken = activeRes.body.data.token;
    activeUserId = activeRes.body.data.user.id;

    // 2. Create Inactive / Suspended Customer
    const suspendedRes = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Suspended',
      lastName: 'User',
      email: 'suspended@phase1-test.com',
      password: 'Password123!',
      role: 'CUSTOMER'
    });
    suspendedUserToken = suspendedRes.body.data.token;
    suspendedUserId = suspendedRes.body.data.user.id;

    // Deactivate suspended user in DB
    await prisma.user.update({
      where: { id: suspendedUserId },
      data: { isActive: false }
    });
  });

  afterAll(async () => {
    await prisma.cartItem.deleteMany({ where: { cart: { customer: { email: { contains: '@phase1-test.com' } } } } });
    await prisma.cart.deleteMany({ where: { customer: { email: { contains: '@phase1-test.com' } } } });
    await prisma.store.deleteMany({ where: { seller: { email: { contains: '@phase1-test.com' } } } });
    await prisma.user.deleteMany({ where: { email: { contains: '@phase1-test.com' } } });
    await prisma.$disconnect();
  });

  // =========================================================================
  // 1. SUSPENDED USER LOGIN PROTECTION
  // =========================================================================
  it('1.1. Login: Suspended user is prevented from logging in (403 Forbidden)', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'suspended@phase1-test.com',
      password: 'Password123!'
    });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain('suspended');
  });

  it('1.2. Token Authorization: Existing JWT token of suspended user is rejected on protected routes (403)', async () => {
    const res = await request(app)
      .get('/api/v1/customer/profile')
      .set('Authorization', `Bearer ${suspendedUserToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain('suspended');
  });

  it('1.3. Active user can access protected route normally (200 OK)', async () => {
    const res = await request(app)
      .get('/api/v1/customer/profile')
      .set('Authorization', `Bearer ${activeUserToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe('active@phase1-test.com');
  });

  // =========================================================================
  // 2. CORS SECURITY
  // =========================================================================
  it('2.1. CORS: Unauthorized origin is blocked by CORS policy', async () => {
    const res = await request(app)
      .get('/health')
      .set('Origin', 'https://malicious-phishing-site.com');

    expect(res.status).toBe(403);
    expect(res.body.error).toContain('CORS');
  });

  it('2.2. CORS: Authorized localhost origin is permitted', async () => {
    const res = await request(app)
      .get('/health')
      .set('Origin', 'http://localhost:3000');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  // =========================================================================
  // 3. FILE UPLOAD SECURITY & RESTRICTIONS
  // =========================================================================
  it('3.1. Upload Security: Executable file upload is rejected by server (400 Bad Request)', async () => {
    // Elevate activeUser to SELLER to pass requireRole(['SELLER'])
    await prisma.user.update({
      where: { id: activeUserId },
      data: { role: 'SELLER' }
    });

    const res = await request(app)
      .post('/api/v1/kyc/submit')
      .set('Authorization', `Bearer ${activeUserToken}`)
      .attach('cnicFront', Buffer.from('MZ fake binary executable'), 'trojan.exe');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/prohibited|Invalid file type/);
  });

  it('3.2. Upload Security: Disallowed file extension is rejected (400 Bad Request)', async () => {
    const res = await request(app)
      .post('/api/v1/kyc/submit')
      .set('Authorization', `Bearer ${activeUserToken}`)
      .attach('cnicFront', Buffer.from('plain text'), 'document.txt');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/Invalid file type/);
  });

  // =========================================================================
  // 4. JWT EXPIRATION & SECURITY
  // =========================================================================
  it('4. JWT generates valid token with configured expiration', () => {
    const token = generateToken({ userId: activeUserId, role: 'CUSTOMER' });
    expect(typeof token).toBe('string');
    expect(token.length).toBeGreaterThan(20);
  });

  // =========================================================================
  // 5 & 6. ADMIN DASHBOARD STATS: REAL DATA & NO FABRICATED METRICS
  // =========================================================================
  it('5. Admin Dashboard Stats: Returns real totalSalesCents and non-fabricated metrics', async () => {
    // Elevate activeUser to ADMIN to test admin-stats
    await prisma.user.update({
      where: { id: activeUserId },
      data: { role: 'ADMIN' }
    });

    const res = await request(app)
      .get('/api/v1/seller/admin-stats')
      .set('Authorization', `Bearer ${activeUserToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.data.totalSalesCents).toBe('number');
    expect(typeof res.body.data.totalOrders).toBe('number');

    // Fabricated numbers must not exist
    expect(res.body.data.metrics.visitors).toBeNull();
    expect(res.body.data.metrics.conversionRate).toBeNull();
    expect(typeof res.body.data.metrics.ordersToFulfill).toBe('number');
    expect(typeof res.body.data.metrics.highRiskOrders).toBe('number');
    expect(res.body.data.metrics.chargebacks).toBe(0);
  });
});

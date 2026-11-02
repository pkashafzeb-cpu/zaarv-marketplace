import 'dotenv/config';
import request from 'supertest';
import app from '../app';
import { PrismaClient } from '@prisma/client';

jest.setTimeout(45000);

const prisma = new PrismaClient();

describe('ZAARV V1 Pre-Launch Verification & Integrity Tests', () => {
  let customerAToken: string;
  let customerBToken: string;
  let sellerAToken: string;
  let sellerBToken: string;
  let adminToken: string;

  let customerAId: string;
  let customerBId: string;
  let sellerAId: string;
  let sellerBId: string;
  let adminId: string;

  let categoryId: string;
  let singleStockProductId: string;
  let sellerAProductId: string;
  let sellerBProductId: string;

  beforeAll(async () => {
    // 1. Cleanup test fixtures — ORDER MATTERS (children before parents)
    await prisma.review.deleteMany({ where: { user: { email: { contains: '@prelaunch-test.com' } } } });
    await prisma.dispute.deleteMany({ where: { reason: { contains: 'Prelaunch Test' } } });
    await prisma.payout.deleteMany({ where: { seller: { email: { contains: '@prelaunch-test.com' } } } });
    await prisma.sellerLedger.deleteMany({ where: { seller: { email: { contains: '@prelaunch-test.com' } } } });
    // CartItems must be deleted before Products (FK constraint)
    await prisma.cartItem.deleteMany({ where: { cart: { customer: { email: { contains: '@prelaunch-test.com' } } } } });
    await prisma.cart.deleteMany({ where: { customer: { email: { contains: '@prelaunch-test.com' } } } });
    // OrderItems must be deleted before Products
    await prisma.orderItem.deleteMany({ where: { product: { title: { contains: 'Prelaunch Test' } } } });
    // SellerOrders before MasterOrders
    await prisma.sellerOrder.deleteMany({ where: { masterOrder: { customer: { email: { contains: '@prelaunch-test.com' } } } } }).catch(() => {});
    await prisma.masterOrder.deleteMany({ where: { customer: { email: { contains: '@prelaunch-test.com' } } } });
    // Now safe to delete products
    await prisma.product.deleteMany({ where: { title: { contains: 'Prelaunch Test' } } });
    await prisma.kYCVerification.deleteMany({ where: { seller: { email: { contains: '@prelaunch-test.com' } } } });
    await prisma.store.deleteMany({ where: { seller: { email: { contains: '@prelaunch-test.com' } } } });
    await prisma.user.deleteMany({ where: { email: { contains: '@prelaunch-test.com' } } });
    await prisma.category.deleteMany({ where: { name: 'Prelaunch Category' } }).catch(() => {});

    // 2. Setup Category
    const category = await prisma.category.create({
      data: { name: 'Prelaunch Category' }
    });
    categoryId = category.id;

    // 3. Register Customer A
    const custARes = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Customer', lastName: 'A',
      email: 'customera@prelaunch-test.com',
      password: 'Password123!', role: 'CUSTOMER'
    });
    customerAToken = custARes.body.data.token;
    customerAId = custARes.body.data.user.id;

    // 4. Register Customer B
    const custBRes = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Customer', lastName: 'B',
      email: 'customerb@prelaunch-test.com',
      password: 'Password123!', role: 'CUSTOMER'
    });
    customerBToken = custBRes.body.data.token;
    customerBId = custBRes.body.data.user.id;

    // 5. Register Seller A
    const selARes = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Seller', lastName: 'A',
      email: 'sellera@prelaunch-test.com',
      password: 'Password123!', role: 'SELLER'
    });
    sellerAToken = selARes.body.data.token;
    sellerAId = selARes.body.data.user.id;

    // 6. Register Seller B
    const selBRes = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Seller', lastName: 'B',
      email: 'sellerb@prelaunch-test.com',
      password: 'Password123!', role: 'SELLER'
    });
    sellerBToken = selBRes.body.data.token;
    sellerBId = selBRes.body.data.user.id;

    // 7. Register Admin (public registration always sets role=CUSTOMER, must elevate via Prisma)
    const adminRes = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Admin', lastName: 'Super',
      email: 'admin@prelaunch-test.com',
      password: 'Password123!', role: 'ADMIN'
    });
    adminId = adminRes.body.data.user.id;

    // Elevate role directly in DB since public registration cannot self-assign ADMIN
    await prisma.user.update({ where: { id: adminId }, data: { role: 'ADMIN' } });

    // Re-login to get a token with ADMIN role embedded in the JWT
    const adminLoginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@prelaunch-test.com',
      password: 'Password123!'
    });
    adminToken = adminLoginRes.body.data.token;

    // Approve Sellers KYC
    await prisma.kYCVerification.createMany({
      data: [
        { sellerId: sellerAId, fullName: 'Seller A Store', status: 'APPROVED' },
        { sellerId: sellerBId, fullName: 'Seller B Store', status: 'APPROVED' }
      ]
    });

    // 8. Create Test Products
    // Product with exactly 1 unit of stock for concurrency race condition testing
    const p1 = await prisma.product.create({
      data: {
        sellerId: sellerAId,
        categoryId,
        title: 'Prelaunch Test Limited Item',
        description: 'Only 1 unit available',
        priceCents: 2000, // $20.00
        stock: 1,
        status: 'PUBLISHED'
      }
    });
    singleStockProductId = p1.id;

    // Seller A product (stock: 50)
    const pA = await prisma.product.create({
      data: {
        sellerId: sellerAId,
        categoryId,
        title: 'Prelaunch Test Seller A Handbag',
        description: 'Leather handbag',
        priceCents: 5000, // $50.00
        stock: 50,
        status: 'PUBLISHED'
      }
    });
    sellerAProductId = pA.id;

    // Seller B product (stock: 50)
    const pB = await prisma.product.create({
      data: {
        sellerId: sellerBId,
        categoryId,
        title: 'Prelaunch Test Seller B Headset',
        description: 'Wireless headset',
        priceCents: 10000, // $100.00
        stock: 50,
        status: 'PUBLISHED'
      }
    });
    sellerBProductId = pB.id;
  });

  afterAll(async () => {
    // Teardown — ORDER MATTERS: child records must be deleted before parents
    // 1. Delete reviews (reference users + products)
    await prisma.review.deleteMany({ where: { user: { email: { contains: '@prelaunch-test.com' } } } });
    // 2. Delete disputes (reference sellerOrders)
    await prisma.dispute.deleteMany({ where: { reason: { contains: 'Prelaunch Test' } } });
    // 3. Delete payouts + ledger (reference sellers)
    await prisma.payout.deleteMany({ where: { seller: { email: { contains: '@prelaunch-test.com' } } } });
    await prisma.sellerLedger.deleteMany({ where: { seller: { email: { contains: '@prelaunch-test.com' } } } });
    // 4. Delete cart items BEFORE products (FK: CartItem.productId → Product)
    await prisma.cartItem.deleteMany({ where: { cart: { customer: { email: { contains: '@prelaunch-test.com' } } } } });
    await prisma.cart.deleteMany({ where: { customer: { email: { contains: '@prelaunch-test.com' } } } });
    // 5. Delete order items BEFORE products (FK: OrderItem.productId → Product)
    await prisma.orderItem.deleteMany({ where: { product: { title: { contains: 'Prelaunch Test' } } } });
    // 6. Delete seller orders + master orders
    await prisma.sellerOrder.deleteMany({ where: { masterOrder: { customer: { email: { contains: '@prelaunch-test.com' } } } } });
    await prisma.masterOrder.deleteMany({ where: { customer: { email: { contains: '@prelaunch-test.com' } } } });
    // 7. Now safe to delete products
    await prisma.product.deleteMany({ where: { title: { contains: 'Prelaunch Test' } } });
    // 8. KYC + store + users
    await prisma.kYCVerification.deleteMany({ where: { seller: { email: { contains: '@prelaunch-test.com' } } } });
    await prisma.store.deleteMany({ where: { seller: { email: { contains: '@prelaunch-test.com' } } } });
    await prisma.user.deleteMany({ where: { email: { contains: '@prelaunch-test.com' } } });
    // 9. Category
    await prisma.category.deleteMany({ where: { id: categoryId } });
    await prisma.$disconnect();
  });

  // =========================================================================
  // 1. CONCURRENCY: Simultaneous purchase on last unit of stock
  // =========================================================================
  it('1. Concurrency: Two customers attempt to buy the last unit; overselling is prevented', async () => {
    // Both Customer A and Customer B add the single-stock product to their cart
    await request(app)
      .post('/api/v1/cart/add')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ productId: singleStockProductId, quantity: 1 });

    await request(app)
      .post('/api/v1/cart/add')
      .set('Authorization', `Bearer ${customerBToken}`)
      .send({ productId: singleStockProductId, quantity: 1 });

    const shippingAddress = {
      street1: '123 Market St', city: 'Dallas', state: 'TX', zipCode: '75001', country: 'US'
    };

    // Execute simultaneous checkout requests
    const [resA, resB] = await Promise.all([
      request(app).post('/api/v1/checkout').set('Authorization', `Bearer ${customerAToken}`).send({ shippingAddress }),
      request(app).post('/api/v1/checkout').set('Authorization', `Bearer ${customerBToken}`).send({ shippingAddress })
    ]);

    const results = [resA, resB];
    const successes = results.filter(r => r.status === 201);
    const conflicts = results.filter(r => r.status === 409 || r.status === 400);

    // Exactly one checkout must succeed and one must be rejected with oversell prevention
    expect(successes.length).toBe(1);
    expect(conflicts.length).toBe(1);

    // Verify stock in database is now exactly 0, NEVER negative
    const product = await prisma.product.findUnique({ where: { id: singleStockProductId } });
    expect(product?.stock).toBe(0);
  });

  // =========================================================================
  // 2. MULTI-VENDOR CHECKOUT: Splitting into Master Order & Seller Orders
  // =========================================================================
  let multiVendorMasterOrderId: string;
  it('2. Multi-Vendor Order: One customer orders from Seller A & Seller B in 1 checkout', async () => {
    // Customer A adds items from both Seller A and Seller B
    await request(app)
      .post('/api/v1/cart/add')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ productId: sellerAProductId, quantity: 2 }); // 2 * $50 = $100

    await request(app)
      .post('/api/v1/cart/add')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ productId: sellerBProductId, quantity: 1 }); // 1 * $100 = $100

    const res = await request(app)
      .post('/api/v1/checkout')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        paymentMethod: 'COD',
        shippingAddress: {
          street1: '456 Main St', city: 'Houston', state: 'TX', zipCode: '77001', country: 'US'
        }
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    
    const masterOrder = res.body.data.masterOrder;
    expect(masterOrder.paymentMethod).toBe('COD');
    expect(masterOrder.paymentStatus).toBe('PENDING_PAYMENT');
    multiVendorMasterOrderId = masterOrder.id;

    // Verify database has 1 Master Order and exactly 2 separate Seller Orders
    const sellerOrders = await prisma.sellerOrder.findMany({
      where: { masterOrderId: masterOrder.id }
    });
    expect(sellerOrders.length).toBe(2);

    const sellerAOrder = sellerOrders.find(so => so.sellerId === sellerAId);
    const sellerBOrder = sellerOrders.find(so => so.sellerId === sellerBId);

    expect(sellerAOrder?.subtotalCents).toBe(10000); // $100.00
    expect(sellerBOrder?.subtotalCents).toBe(10000); // $100.00
  });

  // =========================================================================
  // 3. COD CREATION & UNPAID STATUS
  // =========================================================================
  it('3. COD Order: Created with correct unpaid status and no external payment charge', async () => {
    const masterOrder = await prisma.masterOrder.findUnique({
      where: { id: multiVendorMasterOrderId }
    });

    expect(masterOrder?.paymentMethod).toBe('COD');
    expect(masterOrder?.paymentStatus).toBe('PENDING_PAYMENT');
  });

  // =========================================================================
  // 4. MANUAL PAYMENT COLLECTION BY ADMIN & LEDGER UPDATE
  // =========================================================================
  it('4. Payment Collection: Admin marks COD payment collected; updates order and seller ledgers', async () => {
    const res = await request(app)
      .patch(`/api/v1/orders/admin/payments/${multiVendorMasterOrderId}/mark-collected`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    // Verify Master Order and Seller Orders are now PAID
    const updatedMaster = await prisma.masterOrder.findUnique({
      where: { id: multiVendorMasterOrderId },
      include: { sellerOrders: true }
    });
    expect(updatedMaster?.paymentStatus).toBe('PAID');
    expect(updatedMaster?.sellerOrders.every(so => so.status === 'PAID')).toBe(true);

    // Verify Seller Ledgers were credited with net earnings (subtotal - commission)
    const ledgerA = await prisma.sellerLedger.findFirst({
      where: { sellerId: sellerAId, transactionType: 'SALE' }
    });
    expect(ledgerA).not.toBeNull();
    expect(ledgerA!.amountCents).toBeGreaterThan(0);
  });

  // =========================================================================
  // 5. SELLER PAYOUT & LEDGER DEBIT
  // =========================================================================
  it('5. Payouts: Admin creates manual payout; ledger is debited with negative amount', async () => {
    const res = await request(app)
      .post('/api/v1/seller/payouts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        sellerId: sellerAId,
        amountCents: 5000, // $50.00 payout
        providerRef: 'BANK-TRF-001'
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('SENT');

    // Check ledger contains a negative transaction for payout
    const payoutLedger = await prisma.sellerLedger.findFirst({
      where: { sellerId: sellerAId, transactionType: 'PAYOUT' }
    });
    expect(payoutLedger?.amountCents).toBe(-5000);
  });

  // =========================================================================
  // 6. ORDER CANCELLATION & ATOMIC STOCK RESTORATION
  // =========================================================================
  it('6. Order Cancellation: Customer cancels unfulfilled order; stock is atomically restored', async () => {
    // Clear CustomerB's cart first — Test 1 may have left a 0-stock item in it causing checkout failure
    await prisma.cartItem.deleteMany({ where: { cart: { customerId: customerBId } } });

    // Customer B orders 5 handbags from Seller A
    await request(app)
      .post('/api/v1/cart/add')
      .set('Authorization', `Bearer ${customerBToken}`)
      .send({ productId: sellerAProductId, quantity: 5 });

    const checkoutRes = await request(app)
      .post('/api/v1/checkout')
      .set('Authorization', `Bearer ${customerBToken}`)
      .send({
        paymentMethod: 'COD',
        shippingAddress: {
          street1: '789 Oak St', city: 'Austin', state: 'TX', zipCode: '78701', country: 'US'
        }
      });

    expect(checkoutRes.status).toBe(201); // Verify checkout succeeded before proceeding
    const orderId = checkoutRes.body.data.masterOrder.id;

    // Stock was reduced by 5
    const stockBeforeCancel = await prisma.product.findUnique({ where: { id: sellerAProductId } });

    // Cancel order
    const cancelRes = await request(app)
      .post(`/api/v1/orders/my-orders/${orderId}/cancel`)
      .set('Authorization', `Bearer ${customerBToken}`);

    expect(cancelRes.status).toBe(200);

    // Stock must be restored (+5)
    const stockAfterCancel = await prisma.product.findUnique({ where: { id: sellerAProductId } });
    expect(stockAfterCancel!.stock).toBe(stockBeforeCancel!.stock + 5);
  });

  // =========================================================================
  // 7. AUTHORIZATION: Customer A cannot view Customer B orders (403)
  // =========================================================================
  it('7. Security: Customer A cannot access Customer B order details (403 Unauthorized)', async () => {
    const res = await request(app)
      .get(`/api/v1/orders/my-orders/${multiVendorMasterOrderId}`)
      .set('Authorization', `Bearer ${customerBToken}`); // Customer B tries to view Customer A's order

    expect(res.status).toBe(403);
    expect(res.body.error).toContain('Unauthorized');
  });

  // =========================================================================
  // 8. AUTHORIZATION: Seller B cannot edit Seller A product (403)
  // =========================================================================
  it('8. Security: Seller B cannot delete or modify Seller A product (403 Unauthorized)', async () => {
    const res = await request(app)
      .delete(`/api/v1/products/${sellerAProductId}`)
      .set('Authorization', `Bearer ${sellerBToken}`); // Seller B tries to delete Seller A product

    expect(res.status).toBe(403);
  });

  // =========================================================================
  // 9. KYC SECURITY: Private document cannot be accessed without auth (403/401)
  // =========================================================================
  it('9. KYC Security: KYC file cannot be accessed publicly without authorized credentials', async () => {
    // Attempt unauthenticated access to KYC file endpoint (route is /file/:filename - singular)
    const res = await request(app).get('/api/v1/kyc/file/fake-cnic.png');
    expect(res.status).toBe(401); // Blocked by auth middleware
  });

  // =========================================================================
  // 10. VERIFIED PURCHASE: Non-buyer cannot review product (403)
  // =========================================================================
  it('10. Verified Reviews: Customer who did not buy product cannot submit review (403 Forbidden)', async () => {
    const res = await request(app)
      .post(`/api/v1/catalog/products/${singleStockProductId}/reviews`)
      .set('Authorization', `Bearer ${customerBToken}`)
      .send({
        rating: 5,
        text: 'Prelaunch Test Fake Review'
      });

    expect(res.status).toBe(403);
    expect(res.body.error).toContain('You can only review products you have purchased');
  });

  // =========================================================================
  // 11. DISPUTES: Customer can open dispute on their own seller order
  // =========================================================================
  it('11. Disputes: Customer can open dispute and Admin can resolve it', async () => {
    const sellerOrder = await prisma.sellerOrder.findFirst({
      where: { masterOrderId: multiVendorMasterOrderId }
    });
    expect(sellerOrder).not.toBeNull();

    // Customer A opens dispute
    const disputeRes = await request(app)
      .post('/api/v1/disputes')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        sellerOrderId: sellerOrder!.id,
        reason: 'Prelaunch Test: Item was damaged during transit',
        evidenceUrl: 'https://example.com/evidence.png'
      });

    expect(disputeRes.status).toBe(201);
    const disputeId = disputeRes.body.data.id;

    // Admin resolves dispute
    const resolveRes = await request(app)
      .patch(`/api/v1/disputes/${disputeId}/resolve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'RESOLVED' });

    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.message).toContain('Dispute resolved');
  });
});

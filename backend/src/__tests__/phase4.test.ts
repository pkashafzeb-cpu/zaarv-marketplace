import 'dotenv/config';
import request from 'supertest';
import app from '../app';
import { PrismaClient } from '@prisma/client';

jest.setTimeout(60000);

const prisma = new PrismaClient();
const RUN_ID = Date.now();
const TEST_EMAIL_DOMAIN = `@p4-${RUN_ID}.test`;

describe('ZAARV V1 Phase 4: Order Fulfillment, Shipping & Returns Suite', () => {
  let adminUserId: string;
  let adminToken: string;
  let seller1UserId: string;
  let seller1Token: string;
  let seller2UserId: string;
  let seller2Token: string;
  let customerUserId: string;
  let customerToken: string;

  let categoryId: string;
  let product1Id: string;
  let product2Id: string;
  let returnProfile1Id: string;

  beforeAll(async () => {
    // 1. Create Admin
    const adminRes = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Admin', lastName: 'P4',
      email: `admin${TEST_EMAIL_DOMAIN}`, password: 'Password123!', role: 'CUSTOMER'
    });
    adminUserId = adminRes.body.data.user.id;
    adminToken = adminRes.body.data.token;
    await prisma.user.update({ where: { id: adminUserId }, data: { role: 'ADMIN' } });

    // 2. Create Seller 1
    const seller1Res = await request(app).post('/api/v1/auth/register').send({
      firstName: 'SellerOne', lastName: 'P4',
      email: `seller1${TEST_EMAIL_DOMAIN}`, password: 'Password123!', role: 'SELLER'
    });
    seller1UserId = seller1Res.body.data.user.id;
    seller1Token = seller1Res.body.data.token;

    // 3. Create Seller 2
    const seller2Res = await request(app).post('/api/v1/auth/register').send({
      firstName: 'SellerTwo', lastName: 'P4',
      email: `seller2${TEST_EMAIL_DOMAIN}`, password: 'Password123!', role: 'SELLER'
    });
    seller2UserId = seller2Res.body.data.user.id;
    seller2Token = seller2Res.body.data.token;

    // 4. Create Customer
    const custRes = await request(app).post('/api/v1/auth/register').send({
      firstName: 'Customer', lastName: 'P4',
      email: `customer${TEST_EMAIL_DOMAIN}`, password: 'Password123!', role: 'CUSTOMER'
    });
    customerUserId = custRes.body.data.user.id;
    customerToken = custRes.body.data.token;

    // 5. Seed Category & Return Profile
    const cat = await prisma.category.create({
      data: { name: `Cat P4 ${RUN_ID}` }
    });
    categoryId = cat.id;

    const retProf = await prisma.returnProfile.create({
      data: {
        sellerId: seller1UserId,
        name: '30-Day Money Back Guarantee',
        acceptReturns: true,
        returnWindowDays: 30,
        returnShippingPaidBy: 'SELLER',
        refundMethod: 'MONEY_BACK',
        isDefault: true
      }
    });
    returnProfile1Id = retProf.id;

    // 6. Create Products
    const p1 = await prisma.product.create({
      data: {
        title: `P4 Product 1 ${RUN_ID}`,
        description: 'Product for Seller 1',
        priceCents: 3000,
        stock: 50,
        status: 'PUBLISHED',
        sellerId: seller1UserId,
        categoryId: cat.id,
        returnProfileId: retProf.id
      }
    });
    product1Id = p1.id;

    const p2 = await prisma.product.create({
      data: {
        title: `P4 Product 2 ${RUN_ID}`,
        description: 'Product for Seller 2',
        priceCents: 4500,
        stock: 50,
        status: 'PUBLISHED',
        sellerId: seller2UserId,
        categoryId: cat.id
      }
    });
    product2Id = p2.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  // ==========================================
  // SECTION 1: ORDER FULFILLMENT & SELLER ISOLATION
  // ==========================================
  describe('1. Order Fulfillment & Multi-Seller Separation', () => {
    let masterOrderId: string;
    let seller1OrderId: string;
    let seller2OrderId: string;

    beforeAll(async () => {
      // Seed a multi-seller master order
      const mOrder = await prisma.masterOrder.create({
        data: {
          customerId: customerUserId,
          totalAmountCents: 7500,
          shippingAmountCents: 500,
          paymentStatus: 'PAID',
          paymentMethod: 'COD'
        }
      });
      masterOrderId = mOrder.id;

      const so1 = await prisma.sellerOrder.create({
        data: {
          masterOrderId: mOrder.id,
          sellerId: seller1UserId,
          subtotalCents: 3000,
          commissionCents: 150,
          status: 'PAID',
          orderItems: {
            create: { productId: product1Id, quantity: 1, priceAtPurchase: 3000 }
          }
        }
      });
      seller1OrderId = so1.id;

      const so2 = await prisma.sellerOrder.create({
        data: {
          masterOrderId: mOrder.id,
          sellerId: seller2UserId,
          subtotalCents: 4500,
          commissionCents: 225,
          status: 'PAID',
          orderItems: {
            create: { productId: product2Id, quantity: 1, priceAtPurchase: 4500 }
          }
        }
      });
      seller2OrderId = so2.id;
    });

    it('should allow customer to access their own order details', async () => {
      const res = await request(app)
        .get(`/api/v1/orders/my-orders/${masterOrderId}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(masterOrderId);
      expect(res.body.data.sellerOrders.length).toBe(2);
    });

    it('should enforce strict seller isolation (Seller 1 only sees their order)', async () => {
      const res = await request(app)
        .get('/api/v1/orders/seller-orders')
        .set('Authorization', `Bearer ${seller1Token}`);

      expect(res.status).toBe(200);
      const orders = res.body.data.orders;
      expect(orders.some((o: any) => o.id === seller1OrderId)).toBe(true);
      expect(orders.some((o: any) => o.id === seller2OrderId)).toBe(false);
    });

    it('should allow admin to view all orders across all sellers', async () => {
      const res = await request(app)
        .get('/api/v1/orders/admin/all')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.orders.length).toBeGreaterThanOrEqual(1);
    });

    it('should validate and advance fulfillment status transition (PAID -> PROCESSING)', async () => {
      const res = await request(app)
        .patch(`/api/v1/orders/seller-orders/${seller1OrderId}/status`)
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ status: 'PROCESSING', notes: 'Item packed in warehouse' });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('PROCESSING');

      // Verify status transition history
      const history = await prisma.orderStatusHistory.findFirst({
        where: { sellerOrderId: seller1OrderId, toStatus: 'PROCESSING' }
      });
      expect(history).toBeDefined();
      expect(history?.notes).toBe('Item packed in warehouse');
    });

    it('should reject invalid backward or unauthorized status transitions', async () => {
      // Seller 2 trying to modify Seller 1 order
      const unauthRes = await request(app)
        .patch(`/api/v1/orders/seller-orders/${seller1OrderId}/status`)
        .set('Authorization', `Bearer ${seller2Token}`)
        .send({ status: 'DELIVERED' });
      expect(unauthRes.status).toBe(403);

      // Invalid transition: PROCESSING -> PAID (backward)
      const invalidRes = await request(app)
        .patch(`/api/v1/orders/seller-orders/${seller1OrderId}/status`)
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ status: 'PAID' });
      expect(invalidRes.status).toBe(400);
      expect(invalidRes.body.error).toMatch(/cannot transition/i);
    });
  });

  // ==========================================
  // SECTION 2: SHIPPING & TRACKING
  // ==========================================
  describe('2. Shipping & Tracking Management', () => {
    let sellerOrderId: string;
    let shipmentId: string;

    beforeAll(async () => {
      const mOrder = await prisma.masterOrder.create({
        data: {
          customerId: customerUserId,
          totalAmountCents: 3000,
          paymentStatus: 'PAID'
        }
      });
      const so = await prisma.sellerOrder.create({
        data: {
          masterOrderId: mOrder.id,
          sellerId: seller1UserId,
          subtotalCents: 3000,
          status: 'PROCESSING'
        }
      });
      sellerOrderId = so.id;
    });

    it('should allow seller to create shipment with tracking details', async () => {
      const res = await request(app)
        .post('/api/v1/orders/tracking')
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({
          sellerOrderId,
          carrier: 'TCS Pakistan',
          trackingNumber: `TCS-${RUN_ID}`,
          estimatedDeliveryDate: new Date(Date.now() + 86400000 * 3).toISOString(),
          shipmentNotes: 'Fragile package'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.carrier).toBe('TCS Pakistan');
      expect(res.body.data.trackingNumber).toBe(`TCS-${RUN_ID}`);
      shipmentId = res.body.data.id;

      // Order status should advance to SHIPPED
      const updatedOrder = await prisma.sellerOrder.findUnique({ where: { id: sellerOrderId } });
      expect(updatedOrder?.status).toBe('SHIPPED');
    });

    it('should allow seller to append historical tracking milestones without overwriting', async () => {
      const res = await request(app)
        .post(`/api/v1/orders/tracking/${shipmentId}/milestone`)
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({
          status: 'Customs Cleared',
          location: 'Lahore Hub',
          description: 'Package passed security scanning'
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('Customs Cleared');

      // Verify multiple milestones exist in history
      const updates = await prisma.trackingUpdate.findMany({ where: { shipmentId } });
      expect(updates.length).toBeGreaterThanOrEqual(2);
    });

    it('should prevent Seller 2 from adding tracking or milestones to Seller 1 order', async () => {
      const res = await request(app)
        .post(`/api/v1/orders/tracking/${shipmentId}/milestone`)
        .set('Authorization', `Bearer ${seller2Token}`)
        .send({ status: 'Delivered' });

      expect(res.status).toBe(403);
    });

    it('should advance order to DELIVERED when delivered milestone is reached', async () => {
      const res = await request(app)
        .post(`/api/v1/orders/tracking/${shipmentId}/milestone`)
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({
          status: 'Delivered to recipient',
          location: 'Customer Address',
          description: 'Signed by recipient'
        });

      expect(res.status).toBe(200);
      const updatedOrder = await prisma.sellerOrder.findUnique({ where: { id: sellerOrderId } });
      expect(updatedOrder?.status).toBe('DELIVERED');
    });
  });

  // ==========================================
  // SECTION 3: ORDER CANCELLATION WORKFLOW
  // ==========================================
  describe('3. Controlled Order Cancellation', () => {
    let orderToCancelId: string;
    let cancellationReqId: string;

    beforeAll(async () => {
      const mOrder = await prisma.masterOrder.create({
        data: {
          customerId: customerUserId,
          totalAmountCents: 3000,
          paymentStatus: 'PAID'
        }
      });
      const so = await prisma.sellerOrder.create({
        data: {
          masterOrderId: mOrder.id,
          sellerId: seller1UserId,
          subtotalCents: 3000,
          status: 'PAID',
          orderItems: {
            create: { productId: product1Id, quantity: 2, priceAtPurchase: 1500 }
          }
        }
      });
      orderToCancelId = so.id;
    });

    it('should allow customer to submit cancellation request for an eligible order', async () => {
      const res = await request(app)
        .post('/api/v1/orders/cancel-request')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          sellerOrderId: orderToCancelId,
          reason: 'Changed mind before shipping',
          notes: 'Please cancel promptly'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('PENDING');
      cancellationReqId = res.body.data.id;
    });

    it('should prevent duplicate pending cancellation requests', async () => {
      const res = await request(app)
        .post('/api/v1/orders/cancel-request')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          sellerOrderId: orderToCancelId,
          reason: 'Duplicate request'
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already pending/i);
    });

    it('should allow seller to review and approve cancellation, restoring stock', async () => {
      const initialStock = (await prisma.product.findUnique({ where: { id: product1Id } }))?.stock || 0;

      const res = await request(app)
        .patch(`/api/v1/orders/cancellations/${cancellationReqId}/review`)
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ action: 'APPROVE', reviewNotes: 'Approved per customer request' });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('APPROVED');

      // Order should be marked CANCELLED
      const order = await prisma.sellerOrder.findUnique({ where: { id: orderToCancelId } });
      expect(order?.status).toBe('CANCELLED');

      // Stock should be restored (+2)
      const restoredStock = (await prisma.product.findUnique({ where: { id: product1Id } }))?.stock || 0;
      expect(restoredStock).toBe(initialStock + 2);
    });

    it('should prevent cancellation once order is in incompatible status (e.g. DELIVERED)', async () => {
      // Create a delivered order
      const mOrder = await prisma.masterOrder.create({
        data: { customerId: customerUserId, totalAmountCents: 1000, paymentStatus: 'DELIVERED' }
      });
      const so = await prisma.sellerOrder.create({
        data: { masterOrderId: mOrder.id, sellerId: seller1UserId, subtotalCents: 1000, status: 'DELIVERED' }
      });

      const res = await request(app)
        .post('/api/v1/orders/cancel-request')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ sellerOrderId: so.id, reason: 'Too late to cancel' });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/cannot be cancelled/i);
    });
  });

  // ==========================================
  // SECTION 4 & 5: CUSTOMER RETURNS & LIFECYCLE
  // ==========================================
  describe('4 & 5. Customer Return Requests & Lifecycle', () => {
    let deliveredOrderId: string;
    let orderItemId: string;
    let returnRequestId: string;

    beforeAll(async () => {
      const mOrder = await prisma.masterOrder.create({
        data: { customerId: customerUserId, totalAmountCents: 3000, paymentStatus: 'DELIVERED' }
      });
      const so = await prisma.sellerOrder.create({
        data: {
          masterOrderId: mOrder.id,
          sellerId: seller1UserId,
          subtotalCents: 3000,
          status: 'DELIVERED',
          orderItems: {
            create: { productId: product1Id, quantity: 1, priceAtPurchase: 3000 }
          }
        },
        include: { orderItems: true }
      });
      deliveredOrderId = so.id;
      orderItemId = so.orderItems[0].id;
    });

    it('should allow customer to request return for eligible delivered item', async () => {
      const res = await request(app)
        .post('/api/v1/orders/return-request')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          sellerOrderId: deliveredOrderId,
          orderItemId,
          reason: 'Size does not fit properly',
          evidenceUrl: '/uploads/evidence/size_tag.jpg'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('REQUESTED');
      expect(res.body.data.history.length).toBeGreaterThanOrEqual(1);
      returnRequestId = res.body.data.id;
    });

    it('should prevent duplicate active return requests for the same item', async () => {
      const res = await request(app)
        .post('/api/v1/orders/return-request')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          sellerOrderId: deliveredOrderId,
          orderItemId,
          reason: 'Attempting duplicate return'
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already exists/i);
    });

    it('should allow seller to list returns for their own orders', async () => {
      const res = await request(app)
        .get('/api/v1/orders/seller-returns')
        .set('Authorization', `Bearer ${seller1Token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.returns.some((r: any) => r.id === returnRequestId)).toBe(true);
    });

    it('should enforce return lifecycle transitions (REQUESTED -> APPROVED -> RETURN_SHIPPED -> RETURN_RECEIVED -> INSPECTED -> COMPLETED)', async () => {
      // 1. Seller approves return
      const appRes = await request(app)
        .patch(`/api/v1/orders/returns/${returnRequestId}/status`)
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ status: 'APPROVED', notes: 'Return accepted, please ship back' });
      expect(appRes.status).toBe(200);
      expect(appRes.body.data.status).toBe('APPROVED');

      // 2. Customer submits return shipment tracking
      const shipRes = await request(app)
        .patch(`/api/v1/orders/returns/${returnRequestId}/status`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ status: 'RETURN_SHIPPED', returnTracking: 'TCS-RET-12345' });
      expect(shipRes.status).toBe(200);
      expect(shipRes.body.data.status).toBe('RETURN_SHIPPED');

      // 3. Seller receives return package
      const recRes = await request(app)
        .patch(`/api/v1/orders/returns/${returnRequestId}/status`)
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ status: 'RETURN_RECEIVED', notes: 'Parcel received at depot' });
      expect(recRes.status).toBe(200);
      expect(recRes.body.data.status).toBe('RETURN_RECEIVED');

      // 4. Seller inspects item
      const inspRes = await request(app)
        .patch(`/api/v1/orders/returns/${returnRequestId}/status`)
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ status: 'INSPECTED', notes: 'Item condition verified original' });
      expect(inspRes.status).toBe(200);
      expect(inspRes.body.data.status).toBe('INSPECTED');

      // 5. Seller completes return
      const compRes = await request(app)
        .patch(`/api/v1/orders/returns/${returnRequestId}/status`)
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ status: 'COMPLETED', notes: 'Return finalized' });
      expect(compRes.status).toBe(200);
      expect(compRes.body.data.status).toBe('COMPLETED');
    });

    it('should reject invalid return status transitions (e.g. COMPLETED -> APPROVED)', async () => {
      const res = await request(app)
        .patch(`/api/v1/orders/returns/${returnRequestId}/status`)
        .set('Authorization', `Bearer ${seller1Token}`)
        .send({ status: 'APPROVED' });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/cannot transition/i);
    });

    it('should allow admin to monitor all returns across the platform', async () => {
      const res = await request(app)
        .get('/api/v1/orders/admin/returns')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    });
  });
});

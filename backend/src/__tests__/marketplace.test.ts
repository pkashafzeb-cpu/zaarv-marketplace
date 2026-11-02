import 'dotenv/config';
import request from 'supertest';
import app from '../app';
import { PrismaClient } from '@prisma/client';

jest.setTimeout(30000); // 30s timeout for DB wake

const prisma = new PrismaClient();

describe('ZAARV V1 Integration & State Machine Tests', () => {
  let customerToken: string;
  let sellerToken: string;
  let customerId: string;
  let sellerId: string;
  let categoryId: string;
  let productId: string;
  let cartId: string;
  let masterOrderId: string;
  let sellerOrderId: string;

  beforeAll(async () => {
    // 1. Clean up any previous test data
    await prisma.orderItem.deleteMany({ where: { product: { title: { contains: 'Test Product' } } } });
    await prisma.product.deleteMany({ where: { title: { contains: 'Test Product' } } });
    await prisma.user.deleteMany({ where: { email: { contains: '@test-integration.com' } } });
    await prisma.category.deleteMany({ where: { name: 'Integration Tests Category' } }).catch(() => {});
    
    // 2. Create Category
    const category = await prisma.category.create({
      data: { name: 'Integration Tests Category' }
    });
    categoryId = category.id;


    // 3. Register Seller & Customer
    const sellerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        firstName: 'Test',
        lastName: 'Seller',
        email: 'seller@test-integration.com',
        password: 'Password123!',
        role: 'SELLER'
      });
    sellerToken = sellerRes.body.data.token;
    sellerId = sellerRes.body.data.user.id;

    // Approve Seller KYC so they can create products
    await prisma.kYCVerification.upsert({
      where: { sellerId },
      update: { status: 'APPROVED' },
      create: {
        sellerId,
        status: 'APPROVED',
        fullName: 'Test Seller'
      }
    });

    const customerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        firstName: 'Test',
        lastName: 'Customer',
        email: 'customer@test-integration.com',
        password: 'Password123!',
        role: 'CUSTOMER'
      });
    customerToken = customerRes.body.data.token;
    customerId = customerRes.body.data.user.id;
  });

  afterAll(async () => {
    // Cleanup created artifacts
    await prisma.orderItem.deleteMany({ where: { product: { title: { contains: 'Test Product' } } } });
    await prisma.product.deleteMany({ where: { title: { contains: 'Test Product' } } });
    if (masterOrderId) {
        await prisma.sellerOrder.deleteMany({ where: { masterOrderId } });
        await prisma.masterOrder.deleteMany({ where: { id: masterOrderId } });
    }
    await prisma.store.deleteMany({ where: { sellerId } });
    await prisma.cartItem.deleteMany({ where: { cart: { customerId } } });
    await prisma.cart.deleteMany({ where: { customerId } });
    await prisma.user.deleteMany({ where: { email: { contains: '@test-integration.com' } } });
    await prisma.category.deleteMany({ where: { id: categoryId } });
    await prisma.$disconnect();
  });

  it('Seller can create a product', async () => {
    const res = await request(app)
      .post('/api/v1/products/upsert')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        title: 'Test Product X',
        description: 'A great product',
        priceCents: 1500, // $15.00
        categoryId,
        stock: 10
      });
    
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.stock).toBe(10);
    productId = res.body.data.id;

    // Admin approves product automatically in this mock flow or we manually update it
    await prisma.product.update({ where: { id: productId }, data: { status: 'PUBLISHED' } });
  });

  it('Customer can add product to cart and stock constraints are enforced', async () => {
    // Add 2 items
    let res = await request(app)
      .post('/api/v1/cart/add')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId, quantity: 2 });
    
    expect(res.status).toBe(200);
    expect(res.body.data.items[0].quantity).toBe(2);

    // Try to add 20 (exceeds stock of 10)
    res = await request(app)
      .post('/api/v1/cart/add')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId, quantity: 20 });
    
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('Total quantity exceeds available stock');
  });

  it('Checkout creates Master Order and Seller Orders, and deducts stock', async () => {
    const res = await request(app)
      .post('/api/v1/checkout')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        shippingAddress: {
            street1: '123 Test St',
            city: 'Test City',
            state: 'TX',
            zipCode: '75000',
            country: 'US'
        }
      });
    
    expect(res.status).toBe(201);
    expect(res.body.data.masterOrder.paymentStatus).toBe('PENDING_PAYMENT');
    
    masterOrderId = res.body.data.masterOrder.id;

    // Verify Stock was deducted (10 - 2 = 8)
    const prod = await prisma.product.findUnique({ where: { id: productId } });
    expect(prod?.stock).toBe(8);

    // Get Seller order
    const sellerOrders = await prisma.sellerOrder.findMany({ where: { masterOrderId } });
    expect(sellerOrders.length).toBe(1);
    expect(sellerOrders[0].subtotalCents).toBe(3000); // 2 * 1500
    sellerOrderId = sellerOrders[0].id;
  });

  it('State Machine: Seller can add tracking and update status forward', async () => {
    // Create shipment
    let res = await request(app)
      .post('/api/v1/orders/tracking')
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({
        sellerOrderId,
        carrier: 'UPS',
        trackingNumber: '1Z999999999'
      });
    
    expect(res.status).toBe(201);
    const shipmentId = res.body.data.id;

    // Update forward to "In Transit"
    res = await request(app)
      .patch(`/api/v1/orders/tracking/${shipmentId}`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'In Transit' });
    
    expect(res.status).toBe(200);

    // Verify DB
    const shipment = await prisma.shipment.findUnique({ where: { id: shipmentId } });
    expect(shipment?.status).toBe('In Transit');
  });

  it('State Machine: Prevent backward status updates (In Transit -> Shipped from Pakistan)', async () => {
    const shipment = await prisma.shipment.findFirst({ where: { sellerOrderId } });
    const shipmentId = shipment?.id;

    const res = await request(app)
      .patch(`/api/v1/orders/tracking/${shipmentId}`)
      .set('Authorization', `Bearer ${sellerToken}`)
      .send({ status: 'Shipped from Pakistan' }); // Backward move
    
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('Cannot revert order status');
  });
});

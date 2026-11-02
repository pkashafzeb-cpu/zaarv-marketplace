import 'dotenv/config';
import request from 'supertest';
import app from '../app';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

describe('Phase 5 — Customer Experience & Marketplace Growth Test Suite', () => {
  jest.setTimeout(60000);

  let customerUser: any;
  let customerToken: string;
  let otherCustomerUser: any;
  let otherCustomerToken: string;
  let sellerUser: any;
  let sellerToken: string;
  let otherSellerUser: any;
  let adminUser: any;
  let adminToken: string;
  let store: any;
  let category: any;
  let product1: any;
  let product2: any;
  let masterOrder: any;
  let sellerOrder: any;
  let orderItem: any;

  beforeAll(async () => {
    const secret = process.env.JWT_SECRET || 'test_jwt_secret_zaarv_platform_super_secure_phase1_verification_key_prod_test';

    // 1. Create Customer
    customerUser = await prisma.user.create({
      data: {
        email: `p5_customer_${Date.now()}@example.com`,
        passwordHash: 'dummy',
        firstName: 'Zayd',
        lastName: 'Ahmed',
        role: 'CUSTOMER'
      }
    });
    customerToken = jwt.sign(
      { userId: customerUser.id, email: customerUser.email, role: 'CUSTOMER' },
      secret,
      { expiresIn: '1h' }
    );

    // 2. Create Other Customer
    otherCustomerUser = await prisma.user.create({
      data: {
        email: `p5_othercust_${Date.now()}@example.com`,
        passwordHash: 'dummy',
        firstName: 'Sara',
        lastName: 'Ali',
        role: 'CUSTOMER'
      }
    });
    otherCustomerToken = jwt.sign(
      { userId: otherCustomerUser.id, email: otherCustomerUser.email, role: 'CUSTOMER' },
      secret,
      { expiresIn: '1h' }
    );

    // 3. Create Seller
    sellerUser = await prisma.user.create({
      data: {
        email: `p5_seller_${Date.now()}@example.com`,
        passwordHash: 'dummy',
        firstName: 'Bilal',
        lastName: 'Store',
        role: 'SELLER'
      }
    });
    sellerToken = jwt.sign(
      { userId: sellerUser.id, email: sellerUser.email, role: 'SELLER' },
      secret,
      { expiresIn: '1h' }
    );

    // Create Seller Store
    store = await prisma.store.create({
      data: {
        sellerId: sellerUser.id,
        name: 'Bilal Tech Hub',
        description: 'Quality tech accessories and gadgets with genuine warranty.',
        logoUrl: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=300',
        bannerUrl: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=1200',
        status: 'ACTIVE'
      }
    });

    // 4. Create Other Seller
    otherSellerUser = await prisma.user.create({
      data: {
        email: `p5_otherseller_${Date.now()}@example.com`,
        passwordHash: 'dummy',
        firstName: 'Imran',
        lastName: 'Apparel',
        role: 'SELLER'
      }
    });

    // 5. Create Admin
    adminUser = await prisma.user.create({
      data: {
        email: `p5_admin_${Date.now()}@example.com`,
        passwordHash: 'dummy',
        firstName: 'Admin',
        lastName: 'Super',
        role: 'ADMIN'
      }
    });
    adminToken = jwt.sign(
      { userId: adminUser.id, email: adminUser.email, role: 'ADMIN' },
      secret,
      { expiresIn: '1h' }
    );

    // Create Category
    category = await prisma.category.create({
      data: {
        name: `Electronics ${Date.now()}`
      }
    });

    // Create Products
    product1 = await prisma.product.create({
      data: {
        title: 'Noise Cancelling Wireless Headphones',
        description: 'Immersive sound with 40-hour battery life and ultra-comfortable ear cushions.',
        priceCents: 15000,
        stock: 25,
        status: 'PUBLISHED',
        sellerId: sellerUser.id,
        categoryId: category.id,
        tags: ['audio', 'wireless', 'headphones', 'bluetooth']
      }
    });

    product2 = await prisma.product.create({
      data: {
        title: 'USB-C Fast Charging Cable 2M',
        description: 'Durable nylon braided high-speed charging cable.',
        priceCents: 2000,
        stock: 50,
        status: 'PUBLISHED',
        sellerId: sellerUser.id,
        categoryId: category.id,
        tags: ['cable', 'charger', 'accessories']
      }
    });

    // Create a completed order so customerUser is verified purchaser of product1
    masterOrder = await prisma.masterOrder.create({
      data: {
        customerId: customerUser.id,
        totalAmountCents: 15000,
        shippingAmountCents: 500,
        paymentStatus: 'PAID',
        paymentMethod: 'CARD'
      }
    });

    sellerOrder = await prisma.sellerOrder.create({
      data: {
        masterOrderId: masterOrder.id,
        sellerId: sellerUser.id,
        status: 'DELIVERED',
        subtotalCents: 15000,
        commissionCents: 1500
      }
    });

    orderItem = await prisma.orderItem.create({
      data: {
        sellerOrderId: sellerOrder.id,
        productId: product1.id,
        quantity: 1,
        priceAtPurchase: 15000
      }
    });
  });

  afterAll(async () => {
    // Cleanup records created for Phase 5 tests safely
    const prodIds = [product1?.id, product2?.id].filter(Boolean);
    const userIds = [customerUser?.id, otherCustomerUser?.id, sellerUser?.id, otherSellerUser?.id, adminUser?.id].filter(Boolean);

    if (prodIds.length > 0) {
      await prisma.review.deleteMany({ where: { productId: { in: prodIds } } });
    }
    if (userIds.length > 0) {
      await prisma.wishlistItem.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
    }
    if (sellerOrder?.id) {
      await prisma.orderItem.deleteMany({ where: { sellerOrderId: sellerOrder.id } });
      await prisma.sellerOrder.deleteMany({ where: { id: sellerOrder.id } });
    }
    if (masterOrder?.id) {
      await prisma.masterOrder.deleteMany({ where: { id: masterOrder.id } });
    }
    if (prodIds.length > 0) {
      await prisma.product.deleteMany({ where: { id: { in: prodIds } } });
    }
    if (store?.id) {
      await prisma.store.deleteMany({ where: { id: store.id } });
    }
    if (category?.id) {
      await prisma.category.deleteMany({ where: { id: category.id } });
    }
    if (userIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
    await prisma.$disconnect();
  });

  // ==========================================
  // MODULE 1: NOTIFICATIONS SYSTEM
  // ==========================================
  describe('Module 1: Notifications System', () => {
    let notif1: any;
    let notif2: any;

    it('1.1 Allows creating notifications for users with categorization and deep links', async () => {
      notif1 = await prisma.notification.create({
        data: {
          userId: customerUser.id,
          type: 'ORDER_PLACED',
          category: 'ORDER',
          title: 'Order Confirmed',
          message: 'Your order #12345 has been confirmed by Bilal Tech Hub.',
          link: '/profile/orders',
          isRead: false
        }
      });

      notif2 = await prisma.notification.create({
        data: {
          userId: customerUser.id,
          type: 'SHIPMENT_UPDATE',
          category: 'SHIPMENT',
          title: 'Package Shipped',
          message: 'Your package is on the way via TCS.',
          link: '/profile/orders',
          isRead: false
        }
      });

      expect(notif1.id).toBeDefined();
      expect(notif1.category).toBe('ORDER');
    });

    it('1.2 Customer can fetch their notifications with unread count and pagination', async () => {
      const res = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(2);
      expect(res.body.unreadCount).toBeGreaterThanOrEqual(2);
      expect(res.body.pagination).toBeDefined();
    });

    it('1.3 Customer cannot view another user notifications (ownership isolation)', async () => {
      const res = await request(app)
        .get('/api/v1/notifications')
        .set('Authorization', `Bearer ${otherCustomerToken}`);

      expect(res.status).toBe(200);
      const otherNotifIds = res.body.data.map((n: any) => n.id);
      expect(otherNotifIds).not.toContain(notif1.id);
      expect(otherNotifIds).not.toContain(notif2.id);
    });

    it('1.4 User can mark individual notification as read', async () => {
      const res = await request(app)
        .patch(`/api/v1/notifications/${notif1.id}/read`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isRead).toBe(true);
    });

    it('1.5 User cannot mark another user notification as read', async () => {
      const res = await request(app)
        .patch(`/api/v1/notifications/${notif2.id}/read`)
        .set('Authorization', `Bearer ${otherCustomerToken}`);

      expect(res.status).toBe(403);
    });

    it('1.6 User can mark all notifications as read', async () => {
      const res = await request(app)
        .patch('/api/v1/notifications/mark-all-read')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({});

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const countRes = await request(app)
        .get('/api/v1/notifications/unread-count')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(countRes.body.count).toBe(0);
    });
  });

  // ==========================================
  // MODULE 2: CUSTOMER WISHLIST
  // ==========================================
  describe('Module 2: Customer Wishlist', () => {
    it('2.1 Customer can add a product to their wishlist', async () => {
      const res = await request(app)
        .post('/api/v1/wishlist/add')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ productId: product1.id });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.productId).toBe(product1.id);
    });

    it('2.2 Duplicate wishlist addition is prevented gracefully', async () => {
      const res = await request(app)
        .post('/api/v1/wishlist/add')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ productId: product1.id });

      expect(res.status).toBe(200);
      expect(res.body.message).toContain('already in your wishlist');
    });

    it('2.3 Customer can view their saved wishlist items', async () => {
      const res = await request(app)
        .get('/api/v1/wishlist')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].product.id).toBe(product1.id);
      expect(res.body.data[0].product.title).toBe(product1.title);
    });

    it('2.4 Wishlist is isolated per customer', async () => {
      const res = await request(app)
        .get('/api/v1/wishlist')
        .set('Authorization', `Bearer ${otherCustomerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(0);
    });

    it('2.5 Customer can remove a product from their wishlist', async () => {
      const res = await request(app)
        .delete(`/api/v1/wishlist/${product1.id}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const checkRes = await request(app)
        .get(`/api/v1/wishlist/check/${product1.id}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(checkRes.body.inWishlist).toBe(false);
    });
  });

  // ==========================================
  // MODULE 3: VERIFIED RATINGS & REVIEWS
  // ==========================================
  describe('Module 3: Verified Ratings & Reviews', () => {
    let createdReviewId: string;

    it('3.1 Rejects review from customer who has NOT purchased the product', async () => {
      const res = await request(app)
        .post(`/api/v1/catalog/products/${product1.id}/reviews`)
        .set('Authorization', `Bearer ${otherCustomerToken}`)
        .send({
          rating: 5,
          text: 'Looks awesome but I never bought it!'
        });

      expect(res.status).toBe(403);
      expect(res.body.error).toContain('only review products you have purchased');
    });

    it('3.2 Rejects review with invalid star rating', async () => {
      const res = await request(app)
        .post(`/api/v1/catalog/products/${product1.id}/reviews`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          rating: 6,
          text: 'Invalid 6 star rating'
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('rating (1-5) are required');
    });

    it('3.3 Verified purchaser customer can submit a 1-5 star review', async () => {
      const res = await request(app)
        .post(`/api/v1/catalog/products/${product1.id}/reviews`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          rating: 5,
          text: 'Outstanding sound quality and super deep bass. Highly recommended!',
          photoUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.rating).toBe(5);
      createdReviewId = res.body.data.id;
    });

    it('3.4 Prevents duplicate review for the same product and purchaser', async () => {
      const res = await request(app)
        .post(`/api/v1/catalog/products/${product1.id}/reviews`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          rating: 4,
          text: 'Trying to review again'
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('already reviewed this product');
    });

    it('3.5 Verified reviewer can edit their own review', async () => {
      const res = await request(app)
        .put(`/api/v1/catalog/reviews/${createdReviewId}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          rating: 4,
          text: 'Edited review: Still great after 2 weeks of daily use.'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.rating).toBe(4);
      expect(res.body.data.text).toContain('Edited review');
    });

    it('3.6 Another user cannot edit someone else review', async () => {
      const res = await request(app)
        .put(`/api/v1/catalog/reviews/${createdReviewId}`)
        .set('Authorization', `Bearer ${otherCustomerToken}`)
        .send({
          rating: 1,
          text: 'Hacking someone else review'
        });

      expect(res.status).toBe(403);
    });

    it('3.7 Public endpoint fetches product reviews and aggregated rating summary', async () => {
      const res = await request(app)
        .get(`/api/v1/catalog/products/${product1.id}/reviews?sortBy=highest_rated`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.summary.averageRating).toBe(4);
      expect(res.body.summary.totalReviews).toBe(1);
    });

    it('3.8 Customers can mark a review as helpful', async () => {
      const res = await request(app)
        .post(`/api/v1/catalog/reviews/${createdReviewId}/helpful`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.helpfulCount).toBe(1);
    });
  });

  // ==========================================
  // MODULE 4: PUBLIC SELLER STOREFRONT
  // ==========================================
  describe('Module 4: Public Seller Storefront', () => {
    it('4.1 Public can view seller storefront with store name, logo, banner, and summary', async () => {
      const res = await request(app)
        .get(`/api/v1/catalog/stores/${sellerUser.id}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Bilal Tech Hub');
      expect(res.body.data.description).toContain('Quality tech accessories');
      expect(res.body.data.ratingSummary).toBeDefined();
      expect(res.body.data.ratingSummary.averageRating).toBe(4);
      expect(res.body.data.products.length).toBeGreaterThanOrEqual(2);
    });

    it('4.2 Storefront preserves privacy: never exposes seller password or KYC info', async () => {
      const res = await request(app)
        .get(`/api/v1/catalog/stores/${sellerUser.id}`);

      expect(res.status).toBe(200);
      const storeData = res.body.data;
      expect(storeData.passwordHash).toBeUndefined();
      expect(storeData.cnicFrontUrl).toBeUndefined();
      expect(storeData.bankAccountNumber).toBeUndefined();
      expect(storeData.seller).toBeUndefined(); // Raw seller user model not exposed
    });

    it('4.3 Supports filtering and searching within a seller store catalog', async () => {
      const res = await request(app)
        .get(`/api/v1/catalog/stores/${sellerUser.id}?search=Headphones`);

      expect(res.status).toBe(200);
      expect(res.body.data.products.length).toBe(1);
      expect(res.body.data.products[0].title).toContain('Headphones');
    });

    it('4.4 Returns 404 for nonexistent store', async () => {
      const res = await request(app)
        .get(`/api/v1/catalog/stores/00000000-0000-0000-0000-000000000000`);

      expect(res.status).toBe(404);
    });
  });

  // ==========================================
  // MODULE 5: ADVANCED SEARCH & FILTERING
  // ==========================================
  describe('Module 5: Advanced Search & Filtering', () => {
    it('5.1 Text search matches product title or description', async () => {
      const res = await request(app)
        .get('/api/v1/catalog/products/search?q=Wireless');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.some((p: any) => p.title.includes('Wireless'))).toBe(true);
    });

    it('5.2 Price range filtering accurately filters items', async () => {
      // product2 is $20 (2000 cents), product1 is $150 (15000 cents)
      const res = await request(app)
        .get('/api/v1/catalog/products/search?minPrice=10&maxPrice=50');

      expect(res.status).toBe(200);
      expect(res.body.data.some((p: any) => p.id === product2.id)).toBe(true);
      expect(res.body.data.some((p: any) => p.id === product1.id)).toBe(false);
    });

    it('5.3 Category filtering isolates category items', async () => {
      const res = await request(app)
        .get(`/api/v1/catalog/products/search?categoryId=${category.id}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(2);
    });

    it('5.4 In-stock filtering correctly filters out out-of-stock items', async () => {
      // Temporarily create zero stock product
      const oosProduct = await prisma.product.create({
        data: {
          title: 'Out of Stock Test Item',
          description: 'No stock available',
          priceCents: 1000,
          stock: 0,
          status: 'PUBLISHED',
          sellerId: sellerUser.id,
          categoryId: category.id
        }
      });

      const res = await request(app)
        .get('/api/v1/catalog/products/search?inStock=true');

      expect(res.status).toBe(200);
      const foundIds = res.body.data.map((p: any) => p.id);
      expect(foundIds).not.toContain(oosProduct.id);

      await prisma.product.delete({ where: { id: oosProduct.id } });
    });

    it('5.5 Sorting low-to-high and high-to-low functions properly', async () => {
      const resAsc = await request(app)
        .get('/api/v1/catalog/products/search?sortBy=price_asc');
      expect(resAsc.status).toBe(200);
      if (resAsc.body.data.length >= 2) {
        expect(resAsc.body.data[0].priceCents).toBeLessThanOrEqual(resAsc.body.data[1].priceCents);
      }

      const resDesc = await request(app)
        .get('/api/v1/catalog/products/search?sortBy=price_desc');
      expect(resDesc.status).toBe(200);
      if (resDesc.body.data.length >= 2) {
        expect(resDesc.body.data[0].priceCents).toBeGreaterThanOrEqual(resDesc.body.data[1].priceCents);
      }
    });
  });

  // ==========================================
  // MODULE 6: ADMIN MODERATION SYSTEM
  // ==========================================
  describe('Module 6: Admin Moderation System', () => {
    let testReview: any;

    beforeAll(async () => {
      testReview = await prisma.review.findFirst({
        where: { productId: product1.id }
      });
    });

    it('6.1 Non-admin cannot access admin moderation endpoints', async () => {
      const res = await request(app)
        .get('/api/v1/admin/moderation/reviews')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(403);
    });

    it('6.2 Admin can view all reviews for platform moderation', async () => {
      const res = await request(app)
        .get('/api/v1/admin/moderation/reviews')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('6.3 Admin can hide/moderate an inappropriate review with a reason', async () => {
      const res = await request(app)
        .patch(`/api/v1/admin/moderation/reviews/${testReview.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          isModerated: true,
          moderationReason: 'Contains inappropriate language / promotional links'
        });

      expect(res.status).toBe(200);
      expect(res.body.data.isModerated).toBe(true);
      expect(res.body.data.moderationReason).toContain('inappropriate language');

      // Verify it is now hidden from public product review view
      const publicReviews = await request(app)
        .get(`/api/v1/catalog/products/${product1.id}/reviews`);

      const reviewIds = publicReviews.body.data.map((r: any) => r.id);
      expect(reviewIds).not.toContain(testReview.id);
    });

    it('6.4 Admin can unmoderate and restore review visibility', async () => {
      const res = await request(app)
        .patch(`/api/v1/admin/moderation/reviews/${testReview.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          isModerated: false
        });

      expect(res.status).toBe(200);
      expect(res.body.data.isModerated).toBe(false);
    });

    it('6.5 Admin can moderate a product listing status (e.g. PAUSED or REJECTED)', async () => {
      const res = await request(app)
        .patch(`/api/v1/admin/moderation/products/${product2.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'PAUSED',
          reason: 'Awaiting updated safety compliance documentation'
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('PAUSED');
      expect(res.body.data.adminModerationNotes).toContain('safety compliance');

      // Restore
      await prisma.product.update({
        where: { id: product2.id },
        data: { status: 'PUBLISHED' }
      });
    });

    it('6.6 Admin can moderate and suspend a seller storefront', async () => {
      const res = await request(app)
        .patch(`/api/v1/admin/moderation/stores/${store.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'SUSPENDED',
          reason: 'Investigation of policy non-compliance'
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('SUSPENDED');

      // Restore
      await prisma.store.update({
        where: { id: store.id },
        data: { status: 'ACTIVE' }
      });
    });
  });
});

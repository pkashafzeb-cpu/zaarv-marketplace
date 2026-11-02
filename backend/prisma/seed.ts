import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // 1. Create Admin Settings
  await prisma.adminSettings.upsert({
    where: { id: 'global_settings' },
    update: {},
    create: {
      id: 'global_settings',
      platformCommissionRate: 0.05,
      perOrderChargeCents: 50,
      advertisingFeeRate: 0.02,
      globalReturnWindowDays: 14
    }
  });
  console.log('✅ Admin Settings created');

  // 2. Create Default Subscription Plan
  let basicPlan = await prisma.subscriptionPlan.findFirst({ where: { name: 'Basic Seller' } });
  if (!basicPlan) {
    basicPlan = await prisma.subscriptionPlan.create({
      data: {
        name: 'Basic Seller',
        priceCents: 1500,
        billingPeriod: 'MONTHLY',
        isActive: true
      }
    });
  }
  console.log('✅ Subscription Plans created');

  // 3. Create Categories
  let catClothing = await prisma.category.findFirst({ where: { name: 'Clothing & Apparel' } });
  if (!catClothing) {
    catClothing = await prisma.category.create({
      data: { name: 'Clothing & Apparel', description: 'Traditional and modern wear', isActive: true }
    });
  }

  let catHandicrafts = await prisma.category.findFirst({ where: { name: 'Handicrafts' } });
  if (!catHandicrafts) {
    catHandicrafts = await prisma.category.create({
      data: { name: 'Handicrafts', description: 'Handmade local crafts', isActive: true }
    });
  }
  console.log('✅ Categories created');

  // 4. Create Super Admin User
  const adminPassword = await bcrypt.hash('Admin123!', 10);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@zaarv.com' },
    update: {},
    create: {
      email: 'admin@zaarv.com',
      passwordHash: adminPassword,
      firstName: 'Super',
      lastName: 'Admin',
      role: 'ADMIN',
      isActive: true
    }
  });

  // 5. Create Dummy Customer
  const customerPassword = await bcrypt.hash('Customer123!', 10);
  await prisma.user.upsert({
    where: { email: 'customer@test.com' },
    update: {},
    create: {
      email: 'customer@test.com',
      passwordHash: customerPassword,
      firstName: 'Test',
      lastName: 'Customer',
      role: 'CUSTOMER',
      isActive: true
    }
  });

  // 6. Create Dummy Seller
  const sellerPassword = await bcrypt.hash('Seller123!', 10);
  const seller = await prisma.user.upsert({
    where: { email: 'seller@test.com' },
    update: {},
    create: {
      email: 'seller@test.com',
      passwordHash: sellerPassword,
      firstName: 'Test',
      lastName: 'Seller',
      role: 'SELLER',
      isActive: true
    }
  });

  // Verify Seller KYC
  const existingKyc = await prisma.kYCVerification.findUnique({ where: { sellerId: seller.id } });
  if (!existingKyc) {
    await prisma.kYCVerification.create({
      data: {
        sellerId: seller.id,
        status: 'APPROVED',
        cnicFrontUrl: 'https://example.com/mock-cnic-front.jpg',
        cnicBackUrl: 'https://example.com/mock-cnic-back.jpg',
        adminNotes: 'Auto-approved via seed'
      }
    });
  }

  // Give Seller Subscription
  const existingSub = await prisma.sellerSubscription.findUnique({ where: { sellerId: seller.id } });
  if (!existingSub) {
    await prisma.sellerSubscription.create({
      data: {
        sellerId: seller.id,
        planId: basicPlan.id,
        startDate: new Date(),
        endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)),
        isActive: true
      }
    });
  }

  // Create Seller Store
  const existingStore = await prisma.store.findUnique({ where: { sellerId: seller.id } });
  if (!existingStore) {
    await prisma.store.create({
      data: {
        sellerId: seller.id,
        name: 'Lahore Handicrafts',
        description: 'Authentic handmade goods from Lahore.',
        logoUrl: 'https://example.com/logo.jpg'
      }
    });
  }

  // 7. Add sample product
  const existingProduct = await prisma.product.findFirst({ where: { sku: 'RUG-BLU-001' } });
  if (!existingProduct) {
    await prisma.product.create({
      data: {
        sellerId: seller.id,
        categoryId: catHandicrafts.id,
        title: 'Handwoven Blue Rug',
        description: 'A beautiful handwoven rug.',
        priceCents: 4500, // $45.00
        sku: 'RUG-BLU-001',
        stock: 10,
        weight: 2.5,
        dimensions: '120x80x1',
        status: 'PUBLISHED',
        processingTime: '3-5 days'
      }
    });
  }

  console.log('🎉 Seeding finished successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

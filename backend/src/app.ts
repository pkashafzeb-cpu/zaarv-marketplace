import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';

const app = express();

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
}));

// Configurable CORS: Allow authorized frontend origins while preserving local development
const defaultOrigins = ['http://localhost:3000', 'http://127.0.0.1:3000'];
const configuredOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
  : (process.env.FRONTEND_URL ? [process.env.FRONTEND_URL.trim()] : []);

const allowedOrigins = Array.from(new Set([...defaultOrigins, ...configuredOrigins]));

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, supertest, server-to-server)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'bypass-tunnel-reminder']
  })
);

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static file serving for uploaded images (product images are public, KYC is NOT served publicly)
app.use('/uploads/products', express.static(path.join(__dirname, '../storage/products')));

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({ status: 'ok', message: 'ZAARVE V1 API is running' });
});

import authRoutes from './routes/auth.routes';
import adminSettingsRoutes from './routes/adminSettings.routes';
import categoryRoutes from './routes/category.routes';
import subscriptionPlanRoutes from './routes/subscriptionPlan.routes';
import adminUserRoutes from './routes/adminUser.routes';
import kycRoutes from './routes/kyc.routes';
import sellerSubscriptionRoutes from './routes/sellerSubscription.routes';
import storeRoutes from './routes/store.routes';
import productRoutes from './routes/product.routes';
import catalogRoutes from './routes/catalog.routes';
import customerRoutes from './routes/customer.routes';
import cartRoutes from './routes/cart.routes';
import checkoutRoutes from './routes/checkout.routes';
import orderRoutes from './routes/order.routes';
import sellerDashboardRoutes from './routes/sellerDashboard.routes';
import supportRoutes from './routes/support.routes';
import notificationRoutes from './routes/notification.routes';
import listingProfileRoutes from './routes/listingProfile.routes';
import disputeRoutes from './routes/dispute.routes';
import wishlistRoutes from './routes/wishlist.routes';
import adminModerationRoutes from './routes/adminModeration.routes';

// Mount routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/settings', adminSettingsRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/subscription-plans', subscriptionPlanRoutes);
app.use('/api/v1/admin/users', adminUserRoutes);
app.use('/api/v1/kyc', kycRoutes);
app.use('/api/v1/seller-subscription', sellerSubscriptionRoutes);
app.use('/api/v1/store', storeRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/catalog', catalogRoutes);
app.use('/api/v1/customer', customerRoutes);
app.use('/api/v1/cart', cartRoutes);
app.use('/api/v1/checkout', checkoutRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/seller', sellerDashboardRoutes);
app.use('/api/v1/seller', listingProfileRoutes);
app.use('/api/v1/support', supportRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/disputes', disputeRoutes);
app.use('/api/v1/wishlist', wishlistRoutes);
app.use('/api/v1/admin/moderation', adminModerationRoutes);

// Global Error Handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error(err.stack || err); // Log the detailed error server-side

  if (err.message && err.message.includes('not allowed by CORS')) {
    return res.status(403).json({
      success: false,
      error: 'Access denied by CORS policy.'
    });
  }

  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'File size exceeds maximum allowed limit.'
      });
    }
    return res.status(400).json({
      success: false,
      error: err.message || 'File upload error.'
    });
  }

  const lowerMsg = (err.message || '').toLowerCase();
  if (lowerMsg.includes('invalid file') || lowerMsg.includes('unsupported file') || lowerMsg.includes('executable') || lowerMsg.includes('prohibited')) {
    return res.status(400).json({
      success: false,
      error: err.message
    });
  }

  // Return generic error message to client (Guardrail: Do not leak error details to client)
  res.status(500).json({
    success: false,
    error: 'An internal server error occurred.'
  });
});

export default app;

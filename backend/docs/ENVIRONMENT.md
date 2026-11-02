# Environment Configuration Guide

To run the ZAARV V1 backend, you need a `.env` file in the root of the `backend` directory.

## Required Environment Variables

```env
# Server Configuration
PORT=5000
NODE_ENV=development # change to 'production' when deploying

# Database Configuration (PostgreSQL)
# Format: postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public
DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/zaarv_db?schema=public"

# Security Secrets
# Generate a strong, random 64-character hex string for this in production
JWT_SECRET="your-super-secret-jwt-key-change-me"
JWT_EXPIRES_IN="7d"

# Payment Gateway (To be filled when integration is chosen)
PAYMENT_GATEWAY_API_KEY=""
PAYMENT_WEBHOOK_SECRET=""
```

## Local Setup Instructions for Windows
1. **Install PostgreSQL**: Download and install PostgreSQL for Windows. Create a database named `zaarv_db`.
2. **Update `.env`**: Replace `yourpassword` in the `DATABASE_URL` with your actual Postgres password.
3. **Run Migrations**: Open PowerShell in the `backend` folder and run:
   ```bash
   npx prisma migrate dev --name init
   ```
4. **Start Server**: 
   ```bash
   npm run dev
   ```

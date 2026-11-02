# ZAARV V1 Backend

This is the Node.js/TypeScript backend for ZAARV V1.

## Prerequisites

1. **Node.js**: v18+ recommended.
2. **PostgreSQL**: You must have PostgreSQL installed and running locally.
    - Windows: [Download from EDB](https://www.enterprisedb.com/downloads/postgres-postgresql-downloads)
    - Mac (Homebrew): `brew install postgresql`
    - Or via Docker: `docker run --name zaarv-postgres -e POSTGRES_PASSWORD=mysecretpassword -p 5432:5432 -d postgres`

## Setup

1. Copy `.env.example` to `.env` and update the `DATABASE_URL` with your local PostgreSQL credentials.
   ```bash
   cp .env.example .env
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run Prisma Migrations to setup the database tables:
   ```bash
   npx prisma migrate dev --name init
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

## Architecture Notes
- **Payments**: The checkout flow uses an abstract `IPaymentProvider` interface (`src/modules/payment/interfaces/IPaymentProvider.ts`). Currently, it uses a `MockPaymentProvider`. Once the client chooses a payment gateway, simply implement a new provider and change the `PaymentFactory.ts` to return it.
- **Money**: All monetary amounts are stored as integers (cents) to avoid floating point issues.
- **Order Structure**: A single customer checkout creates one `MasterOrder` (for payment tracking) and one or more `SellerOrder`s (for fulfillment tracking by each seller).

# Backend Workflows & Architecture

## 1. The Multi-Seller Order Split (The Checkout Engine)
When a customer checks out with items from multiple sellers, the backend performs an **Atomic Transaction**:
1. Creates ONE `MasterOrder` (Tracks the total customer payment, shipping, and tax).
2. Creates MULTIPLE `SellerOrder` records (One per unique seller in the cart).
3. Moves `CartItems` to `OrderItems` attached to the respective `SellerOrder`.
4. Decrements `Product.stock` using row-level locking.
5. All statuses are set to `PENDING_PAYMENT`.

*If the database fails at step 4, steps 1, 2, and 3 are automatically rolled back. No orphan records are created.*

## 2. Seller Verification (KYC) Pipeline
A user with role `SELLER` cannot create a store or products until this flow completes:
1. Seller submits KYC Docs (`/api/v1/kyc/submit`) -> Status: `PENDING`.
2. Admin reviews -> Status: `APPROVED` (or `REJECTED` / `REQUEST_INFO`).
3. Seller pays Subscription (`/api/v1/seller-subscription/activate`).
4. Seller creates Store (`/api/v1/store`).

## 3. Product Status Lifecycle
Products are not immediately public.
1. Seller creates product -> Status: `DRAFT`.
2. Seller submits -> Status: `PENDING_REVIEW`.
3. Admin approves -> Status: `PUBLISHED` (Now visible in Public Catalog).
4. If Seller edits a published product, it reverts to `PENDING_REVIEW`.

## 4. Seller Payouts & Ledger
Money is not transferred automatically to sellers upon purchase.
1. Order Confirmed -> Positive entry in `SellerLedger` (Earning).
2. Fees Applied -> Negative entry in `SellerLedger` (Commission/Promo fee).
3. End of Month -> Admin views `balanceCents`.
4. Admin transfers money via bank -> Admin logs the transfer in `/api/v1/seller/payouts` with the Bank Reference ID. This creates a negative entry (Debit) bringing the ledger balance down.

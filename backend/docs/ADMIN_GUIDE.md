# Admin Configuration Guide

As an Admin, you control the marketplace through the `/api/v1/settings` and `/api/v1/subscription-plans` endpoints.

## Global Settings (`/api/v1/settings`)
You can dynamically update:
- `platformCommissionRate`: E.g., `0.05` means ZAARV takes 5% of every seller's subtotal.
- `perOrderChargeCents`: E.g., `50` means ZAARV takes a flat $0.50 on top of the percentage.
- `globalReturnWindowDays`: Default is 14 days.

Changes to these settings take effect *immediately* on the very next checkout. Old orders retain their original fee structure.

## Subscription Plans (`/api/v1/subscription-plans`)
Create plans that sellers must pay to maintain their stores.
- Give the plan a name (e.g., "Pro Seller").
- Set `priceCents` (e.g., `1500` for $15.00).
- Set `billingPeriod` (e.g., `MONTHLY` or `YEARLY`).

## Suspending Users
If a seller violates terms, hit `PATCH /api/v1/admin/users/:userId/status` with `{ isActive: false }`.
This will log an `AuditLog` entry tracing the action back to your Admin ID.

## Payouts
1. Check `/api/v1/seller/balances` to see who is owed money.
2. Send the money via your Corporate Bank Account or Wise.
3. Hit `POST /api/v1/seller/payouts` with the Seller ID and the Bank Reference. This updates their internal ledger.

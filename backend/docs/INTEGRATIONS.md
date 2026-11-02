# Third-Party Integrations Guide

The ZAARV V1 Backend was explicitly designed with a "Three-Pillar Abstraction" architecture. This means the core business logic never talks directly to external APIs like Stripe, FedEx, or Avalara. 

Instead, logic talks to our internal *Interfaces*. When the client finalizes a provider, you only need to write a small "Adapter" class.

## 1. Payment Integration
**Location:** `src/modules/payment/interfaces/IPaymentProvider.ts`
When the client selects a gateway (e.g., Stripe):
1. Create `src/modules/payment/providers/StripePaymentProvider.ts`.
2. Implement the `IPaymentProvider` interface.
3. Update `PaymentFactory.ts` to return your new `StripePaymentProvider`.

**Crucial:** The `handleWebhook` method MUST verify the cryptographic signature sent by the provider using the raw request body.

## 2. Shipping Integration
**Location:** `src/modules/shipping/interfaces/IShippingProvider.ts`
When the client selects a carrier or aggregator (e.g., Shippo, EasyPost):
1. Create `ShippoShippingProvider.ts`.
2. Implement `estimateShipping` to call the Shippo API with origin/destination weights.
3. Implement `createShipment` to generate tracking labels.

## 3. Tax Integration
**Location:** `src/modules/tax/interfaces/ITaxProvider.ts`
When integrating dynamic landed-cost calculations (e.g., Stripe Tax, Avalara):
1. Create `AvalaraTaxProvider.ts`.
2. Implement `estimateTaxes` to return the real-time tax breakdown based on the destination zip and subtotal.
3. Call `commitTaxTransaction` upon order delivery/payment to record the tax liability in the provider's dashboard.

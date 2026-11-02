# ZAARV V1 — AI Development Guardrails

A checklist of mistakes AI coding tools commonly make, and the decisions that are cheap to get right now but expensive to fix once real data and users exist. Hand this to whatever tool is writing the code, alongside the requirements document.

---

## 1. Security Mistakes to Watch For

- **Trusting the frontend.** The single most common AI mistake: calculating order totals, prices, or discounts in the frontend and trusting what it sends back. The backend must always recalculate the final amount itself.
- **Missing authorization checks, not just authentication.** Every action needs an ownership check on the backend. A seller must not be able to edit another seller's product just because they're logged in.
- **Forgetting auth middleware on new routes.** Every single admin-only or seller-only route needs to be verified, not just the first few written.
- **Plain-text or weakly hashed passwords.** Should use a proper hashing algorithm (e.g. bcrypt/argon2) with salting.
- **Storing raw card numbers or CVV.** Never. Only the payment gateway should ever see these — the backend should only store a token/reference.
- **No webhook signature verification.** Payment and any future shipping webhooks must verify the request actually came from the provider.
- **No duplicate-event protection.** Implement idempotency checks to prevent double-crediting or duplicate orders if a webhook is sent twice.
- **Public/unrestricted file storage for KYC documents.** CNIC images and bank documents must be stored in private storage with access control.
- **Overly permissive CORS.** Should be locked to the actual frontend domain(s).
- **No rate limiting on login/auth endpoints.** Must be implemented to prevent brute-force attacks.
- **Leaking error details to the client.** Errors shown to users should be generic; stack traces go to server-side logs only.
- **Unsanitized user content.** Input must be sanitized to prevent XSS.
- **Secrets hardcoded in source code.** API keys, passwords, and secrets belong in environment variables only.

## 2. Money & Payment Handling

- **Using floating-point numbers for currency.** Money should be handled as integers (cents) to avoid floating-point math errors.
- **Creating an order before payment is confirmed.** The order should only be marked paid/confirmed after the backend independently verifies the payment via server-to-server webhook.
- **No idempotency key on checkout.** Backend must recognize retried requests and not create two orders.
- **Commission/fees hardcoded.** Commission, subscription price, and fees must be admin-configurable via the database, not hardcoded in logic.

## 3. Data Integrity & Concurrency

- **Overselling on simultaneous purchases.** Backend needs a proper stock-check-and-decrement protected against race conditions (e.g. database transaction with row locking).
- **No database transactions for multi-step writes.** Creating a Master Order + Seller Orders + updating inventory + writing ledger must succeed or fail together.
- **Schema not designed for Master Order → Seller Order splitting from day one.** Get this relationship right before real data exists.

## 4. Architecture Decisions — Hard to Change Later

- **Payment/shipping/tax provider abstraction.** DO NOT hardcode specific provider SDKs (Stripe, etc.) into checkout logic. Build a generic module/interface, and use an adapter for the specific gateway.
- **Role/permission system bolted on late.** Proper role-based access control must be baked into the API architecture from the start.
- **Inconsistent error-handling patterns.** Establish a single, uniform way of handling errors across the entire codebase.
- **API structure with no versioning consideration.** Small, consistent conventions from the start save pain later.

## 5. Common AI-Coding-Assistant Failure Patterns (General)

- **Hallucinated libraries or APIs.** Ensure libraries used actually exist and are up to date.
- **Code that looks right but skips edge cases.** Pay close attention to empty carts, zero stock, sellers with no products, etc.
- **Silently overwriting working code.** Ensure related working logic is not broken when modifying files.
- **Losing context over a long build.** Do not reintroduce fixed bugs or duplicate logic.
- **Superficial tests.** Tests must check the actual business rule (e.g. "overselling is prevented").
- **Leftover test/example credentials.** No placeholder API keys left in code.

## 6. Pre-Launch Checklist

- [ ] Multi-seller checkout correctly creates one Master Order and separate, independently trackable Seller Orders
- [ ] A failed payment does **not** create a paid/confirmed order
- [ ] Two simultaneous purchase attempts on the last unit of stock cannot both succeed
- [ ] A seller cannot access or edit another seller's data
- [ ] A customer cannot view another customer's orders
- [ ] A customer/seller cannot reach admin-only endpoints
- [ ] Unauthorized users cannot access KYC documents
- [ ] Changing commission/subscription price in the Admin Panel takes effect without a code change
- [ ] All passwords are hashed; no plain-text passwords anywhere in the database
- [ ] No raw card numbers or CVV are stored anywhere in the system

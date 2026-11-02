# Pre-Launch Testing Scenarios

Before launching ZAARV V1 to production, QA must manually verify the following edge cases to ensure the AI Development Guardrails are intact.

### 1. The "Failed Payment" Test
**Action:** Initiate a checkout. When the payment gateway prompts for a card, use a known "Decline" test card.
**Expected Result:** 
- The webhook receives a `payment_failed` event.
- The `MasterOrder` status remains `PENDING_PAYMENT`.
- It does **not** switch to `PAID`.
- The seller is **not** notified to ship the item.

### 2. The "Concurrency / Oversell" Test
**Setup:** Create a product with exactly `1` unit in stock.
**Action:** Open two different browser profiles. Add the item to the cart in both. Click "Checkout" at the exact same millisecond.
**Expected Result:**
- One request succeeds and creates a `PENDING_PAYMENT` order.
- The second request receives a `409 Conflict` error: "Oversell prevented: insufficient stock".
- The product stock in the DB is `0`, not `-1`.

### 3. The "RBAC Isolation" Test
**Action:** Log in as a user with the `CUSTOMER` role. Obtain the JWT token.
**Attempt 1:** Send a `POST` request to `/api/v1/categories` using Postman.
**Expected Result 1:** `403 Forbidden`. Only Admins can create categories.
**Attempt 2:** Send a `GET` request to `/api/v1/orders/seller-orders`.
**Expected Result 2:** `403 Forbidden`. Only Sellers can view the seller dashboard.

### 4. The "Data Leak" Test
**Action:** Intentionally send a malformed JSON body to any POST endpoint to trigger a backend crash.
**Expected Result:** 
- The API returns a generic `{ "success": false, "error": "An internal server error occurred." }`.
- It does **not** return a Node.js stack trace or Prisma SQL query details to the client.

### 5. The "Idempotency" Test
**Action:** Capture the payload of a successful checkout request, including the `idempotencyKey`. Send the exact same request a second time.
**Expected Result:** 
- The backend detects the duplicate key.
- It does **not** create a second order or decrement stock a second time.
- It returns the original order object.

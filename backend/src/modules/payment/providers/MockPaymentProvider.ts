import { 
    IPaymentProvider, 
    PaymentOrderDetails, 
    PaymentSessionResult, 
    PaymentVerificationResult, 
    WebhookEvent 
} from '../interfaces/IPaymentProvider';

/**
 * A mock payment adapter for V1 development and E2E testing.
 * This simulates a successful payment flow without contacting a real gateway.
 */
export class MockPaymentProvider implements IPaymentProvider {
    
    async createPaymentSession(details: PaymentOrderDetails): Promise<PaymentSessionResult> {
        console.log(`[MockPayment] Creating session for order ${details.orderId} - Amount: ${details.amountInCents}`);
        return {
            sessionId: `mock_session_${Date.now()}`,
            checkoutUrl: `http://localhost:3000/mock-checkout?orderId=${details.orderId}`,
            clientSecret: `mock_secret_${Math.random().toString(36).substring(2)}`
        };
    }

    async verifyPayment(transactionReference: string): Promise<PaymentVerificationResult> {
        console.log(`[MockPayment] Verifying payment ${transactionReference}`);
        return {
            success: true,
            providerTransactionId: `mock_txn_${Date.now()}`
        };
    }

    async handleWebhook(rawPayload: any, signature: string): Promise<WebhookEvent> {
        console.log(`[MockPayment] Handling webhook payload`);
        
        // In a real provider, we would cryptographically verify the signature here.
        if (signature !== 'mock_valid_signature') {
            throw new Error('Invalid webhook signature');
        }

        return {
            type: 'payment_success',
            orderId: rawPayload.orderId || 'unknown_order',
            providerTransactionId: `mock_txn_${Date.now()}`,
            rawEvent: rawPayload
        };
    }

    async refundPayment(transactionReference: string, amountInCents: number): Promise<boolean> {
        console.log(`[MockPayment] Refunding ${amountInCents} for txn ${transactionReference}`);
        return true;
    }
}

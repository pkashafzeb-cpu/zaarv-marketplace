// Represents the internal MasterOrder (simplified for now)
export interface PaymentOrderDetails {
    orderId: string;
    amountInCents: number;
    currency: string;
    customerEmail: string;
}

export interface PaymentSessionResult {
    sessionId: string;
    checkoutUrl?: string; // The URL to redirect the user to, if applicable
    clientSecret?: string; // The token for frontend integrations (like Stripe Elements)
}

export interface PaymentVerificationResult {
    success: boolean;
    providerTransactionId?: string;
    amountPaid?: number;
    currency?: string;
}

export interface WebhookEvent {
    type: 'payment_success' | 'payment_failed' | 'refund_success';
    orderId: string;
    providerTransactionId: string;
    rawEvent: any;
}

export interface IPaymentProvider {
    /**
     * Creates a payment session with the provider and returns references for the frontend to complete checkout.
     */
    createPaymentSession(details: PaymentOrderDetails): Promise<PaymentSessionResult>;

    /**
     * Verifies directly with the provider if a transaction succeeded.
     */
    verifyPayment(transactionReference: string): Promise<PaymentVerificationResult>;

    /**
     * Validates and parses an incoming webhook from the provider.
     * Must throw an error if the webhook signature is invalid to prevent spoofing.
     */
    handleWebhook(rawPayload: any, signature: string): Promise<WebhookEvent>;

    /**
     * Issues a refund.
     */
    refundPayment(transactionReference: string, amountInCents: number): Promise<boolean>;
}

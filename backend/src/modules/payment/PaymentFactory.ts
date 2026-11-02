import { IPaymentProvider } from './interfaces/IPaymentProvider';
import { MockPaymentProvider } from './providers/MockPaymentProvider';

export class PaymentFactory {
    static getActiveProvider(): IPaymentProvider {
        // Here we could check process.env.PAYMENT_PROVIDER
        // e.g., if (process.env.PAYMENT_PROVIDER === 'stripe') return new StripePaymentProvider();
        
        // For now, always return the Mock provider as per the guardrail requirements
        // until the client decides on the actual gateway.
        return new MockPaymentProvider();
    }
}

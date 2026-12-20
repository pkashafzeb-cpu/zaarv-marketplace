import { IPaymentProvider } from './interfaces/IPaymentProvider';
import { MockPaymentProvider } from './providers/MockPaymentProvider';
import { SquarePaymentProvider } from './providers/SquarePaymentProvider';

export class PaymentFactory {
    static getActiveProvider(): IPaymentProvider {
        if (
            process.env.PAYMENT_PROVIDER === 'square' ||
            (process.env.SQUARE_ACCESS_TOKEN && process.env.SQUARE_LOCATION_ID)
        ) {
            return new SquarePaymentProvider();
        }
        return new MockPaymentProvider();
    }
}

import crypto from 'crypto';
import {
  IPaymentProvider,
  PaymentOrderDetails,
  PaymentSessionResult,
  PaymentVerificationResult,
  WebhookEvent,
} from '../interfaces/IPaymentProvider';

export class SquarePaymentProvider implements IPaymentProvider {
  private accessToken: string;
  private locationId: string;
  private baseUrl: string;
  private webhookSignatureKey: string;
  private redirectUrl: string;

  constructor() {
    this.accessToken = process.env.SQUARE_ACCESS_TOKEN || '';
    this.locationId = process.env.SQUARE_LOCATION_ID || '';
    const env = (process.env.SQUARE_ENV || 'production').toLowerCase();
    this.baseUrl =
      env === 'sandbox'
        ? 'https://connect.squareupsandbox.com'
        : 'https://connect.squareup.com';
    this.webhookSignatureKey = process.env.SQUARE_WEBHOOK_SIGNATURE_KEY || '';
    this.redirectUrl =
      process.env.SQUARE_REDIRECT_URL ||
      'https://zaarve.co/profile/orders';
  }

  async createPaymentSession(details: PaymentOrderDetails): Promise<PaymentSessionResult> {
    if (!this.accessToken || !this.locationId) {
      throw new Error('Square credentials (SQUARE_ACCESS_TOKEN, SQUARE_LOCATION_ID) are not configured.');
    }

    const idempotencyKey = crypto.randomUUID();
    const response = await fetch(`${this.baseUrl}/v2/online-checkout/payment-links`, {
      method: 'POST',
      headers: {
        'Square-Version': '2024-11-20',
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        idempotency_key: idempotencyKey,
        quick_pay: {
          name: `ZAARVE Order #${details.orderId.slice(0, 8).toUpperCase()}`,
          price_money: {
            amount: details.amountInCents,
            currency: details.currency || 'USD',
          },
          location_id: this.locationId,
        },
        checkout_options: {
          redirect_url: this.redirectUrl,
        },
        payment_note: details.orderId,
      }),
    });

    const data: any = await response.json();
    if (!response.ok || !data.payment_link) {
      const errMsg = data?.errors?.[0]?.detail || 'Failed to create Square payment link';
      throw new Error(errMsg);
    }

    return {
      sessionId: data.payment_link.order_id || data.payment_link.id,
      checkoutUrl: data.payment_link.url,
    };
  }

  async verifyPayment(transactionReference: string): Promise<PaymentVerificationResult> {
    const response = await fetch(`${this.baseUrl}/v2/orders/${transactionReference}`, {
      headers: {
        'Square-Version': '2024-11-20',
        Authorization: `Bearer ${this.accessToken}`,
      },
    });
    const data: any = await response.json();
    if (!response.ok || !data.order) {
      return { success: false };
    }
    const isPaid = data.order.state === 'COMPLETED';
    return {
      success: isPaid,
      providerTransactionId: data.order.id,
      amountPaid: data.order.total_money?.amount,
      currency: data.order.total_money?.currency,
    };
  }

  async handleWebhook(rawPayload: any, signature: string): Promise<WebhookEvent> {
    if (this.webhookSignatureKey && signature) {
      const webhookUrl =
        process.env.SQUARE_WEBHOOK_URL ||
        'https://noble-dodgerblue-eagle-43.hostingersite.com/api/v1/checkout/webhook';
      const bodyStr = typeof rawPayload === 'string' ? rawPayload : JSON.stringify(rawPayload);
      const hmac = crypto
        .createHmac('sha256', this.webhookSignatureKey)
        .update(webhookUrl + bodyStr)
        .digest('base64');
      if (hmac !== signature) {
        throw new Error('Invalid Square webhook signature');
      }
    }

    const event = typeof rawPayload === 'string' ? JSON.parse(rawPayload) : rawPayload;
    const payment = event?.data?.object?.payment || {};
    const status = payment.status;

    let type: WebhookEvent['type'] = 'payment_failed';
    if (status === 'COMPLETED' || event?.type === 'payment.completed') {
      type = 'payment_success';
    }

    return {
      type,
      orderId: payment.note || payment.order_id || '',
      providerTransactionId: payment.id || '',
      rawEvent: event,
    };
  }

  async refundPayment(transactionReference: string, amountInCents: number): Promise<boolean> {
    const response = await fetch(`${this.baseUrl}/v2/refunds`, {
      method: 'POST',
      headers: {
        'Square-Version': '2024-11-20',
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        idempotency_key: crypto.randomUUID(),
        payment_id: transactionReference,
        amount_money: {
          amount: amountInCents,
          currency: 'USD',
        },
      }),
    });
    return response.ok;
  }
}

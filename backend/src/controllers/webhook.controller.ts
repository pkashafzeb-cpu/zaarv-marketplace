import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { PaymentFactory } from '../modules/payment/PaymentFactory';

const prisma = new PrismaClient();
const paymentProvider = PaymentFactory.getActiveProvider();

// Webhook endpoint — called by the payment provider
export const handlePaymentWebhook = async (req: Request, res: Response) => {
  try {
    const signature = req.headers['x-payment-signature'] as string || '';
    
    // Guardrail: Verify webhook signature to prevent spoofing
    const event = await paymentProvider.handleWebhook(req.body, signature);

    // Guardrail: Duplicate-event protection
    // Check if this payment event was already processed
    const existingOrder = await prisma.masterOrder.findFirst({
      where: { paymentProviderRef: event.providerTransactionId, paymentStatus: 'PAID' }
    });
    if (existingOrder) {
      // Already processed — return 200 so the provider stops retrying
      return res.status(200).json({ success: true, message: 'Event already processed' });
    }

    if (event.type === 'payment_success') {
      // Find the master order by the orderId from the webhook
      const masterOrder = await prisma.masterOrder.findFirst({
        where: { paymentProviderRef: event.orderId }
      });

      if (!masterOrder) {
        console.error(`Webhook: No master order found for ref ${event.orderId}`);
        return res.status(404).json({ success: false, error: 'Order not found' });
      }

      // Atomically confirm the order
      await prisma.$transaction(async (tx) => {
        await tx.masterOrder.update({
          where: { id: masterOrder.id },
          data: { paymentStatus: 'PAID', paymentProviderRef: event.providerTransactionId }
        });

        await tx.sellerOrder.updateMany({
          where: { masterOrderId: masterOrder.id },
          data: { status: 'PAID' }
        });
      });

      return res.status(200).json({ success: true, message: 'Payment confirmed' });
    }

    if (event.type === 'payment_failed') {
      // Guardrail: A failed payment must NOT create a paid/confirmed order
      // The order stays in PENDING_PAYMENT — nothing changes
      // Optionally, we could cancel the order and restore stock here
      return res.status(200).json({ success: true, message: 'Payment failure noted' });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Webhook error:', error);
    // Return 500 so the provider retries later
    return res.status(500).json({ success: false, error: 'Webhook processing failed' });
  }
};

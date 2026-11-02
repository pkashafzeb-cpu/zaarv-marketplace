import { IShippingProvider, ShippingEstimateRequest, ShippingEstimateResult, TrackingUpdateEvent } from '../interfaces/IShippingProvider';

/**
 * A manual/mock shipping provider for V1.
 * Relies on manual seller inputs rather than an automated carrier API.
 */
export class ManualShippingProvider implements IShippingProvider {
    
    async estimateShipping(request: ShippingEstimateRequest): Promise<ShippingEstimateResult> {
        // In a real V1, this might read from the Seller's store settings.
        // For now, we mock a standard $5.00 shipping cost.
        return {
            costCents: 500, 
            estimatedDays: 7,
            carrierName: 'Standard Shipping'
        };
    }

    async createShipment(sellerOrderId: string): Promise<{ trackingNumber: string; labelUrl?: string }> {
        // Sellers will manually enter tracking numbers in V1, so this returns a placeholder
        return {
            trackingNumber: 'MANUAL_ENTRY_REQUIRED'
        };
    }

    async handleTrackingWebhook(rawPayload: any, signature: string): Promise<TrackingUpdateEvent> {
        throw new Error("Webhooks are not supported in Manual Shipping Mode.");
    }
}

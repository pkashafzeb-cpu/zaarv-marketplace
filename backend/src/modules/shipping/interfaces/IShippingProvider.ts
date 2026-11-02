export interface ShippingEstimateRequest {
    originZip: string;
    originCountry: string;
    destinationZip: string;
    destinationCountry: string;
    weight: number;
    dimensions?: string;
}

export interface ShippingEstimateResult {
    costCents: number;
    estimatedDays: number;
    carrierName: string;
}

export interface TrackingUpdateEvent {
    sellerOrderId: string;
    trackingNumber: string;
    status: string; // e.g., 'SHIPPED', 'IN_TRANSIT', 'DELIVERED'
    rawEventPayload?: any;
}

export interface IShippingProvider {
    /**
     * Estimates shipping cost based on origin and destination.
     * V1 will likely just return a basic flat rate or manual seller setting.
     */
    estimateShipping(request: ShippingEstimateRequest): Promise<ShippingEstimateResult>;

    /**
     * Creates a shipment label or record with the carrier.
     * In V1, this might be a no-op if sellers are handling it manually.
     */
    createShipment(sellerOrderId: string): Promise<{ trackingNumber: string; labelUrl?: string }>;

    /**
     * Handles webhooks from carriers to automatically update tracking status.
     * In V1, this might be unused in favor of manual seller updates.
     */
    handleTrackingWebhook(rawPayload: any, signature: string): Promise<TrackingUpdateEvent>;
}

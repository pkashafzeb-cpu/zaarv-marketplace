export interface TaxEstimateRequest {
    subtotalCents: number;
    shippingCents: number;
    destinationCountry: string;
    destinationState?: string;
    destinationZip: string;
}

export interface TaxEstimateResult {
    totalTaxCents: number;
    taxRateApplied: number;
    breakdown?: any;
}

export interface ITaxProvider {
    /**
     * Estimates the tax/duties for a given cart or order subtotal.
     */
    estimateTaxes(request: TaxEstimateRequest): Promise<TaxEstimateResult>;

    /**
     * Commits the tax transaction to the provider's ledger (e.g. Avalara or Stripe Tax).
     */
    commitTaxTransaction(orderId: string, request: TaxEstimateRequest): Promise<boolean>;
}

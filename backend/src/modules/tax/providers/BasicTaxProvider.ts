import { ITaxProvider, TaxEstimateRequest, TaxEstimateResult } from '../interfaces/ITaxProvider';

/**
 * A basic tax provider for V1.
 * Currently uses a flat estimate or 0% until a real provider (like Avalara) is integrated.
 */
export class BasicTaxProvider implements ITaxProvider {
    
    async estimateTaxes(request: TaxEstimateRequest): Promise<TaxEstimateResult> {
        // Mocking a standard 0% tax rate for now, or a simple 5% flat tax.
        // Let's assume a basic flat 5% tax for estimation in V1
        const taxRate = 0.05;
        const taxableAmount = request.subtotalCents; // typically shipping isn't taxed in some regions, keeping it simple
        
        return {
            totalTaxCents: Math.round(taxableAmount * taxRate),
            taxRateApplied: taxRate
        };
    }

    async commitTaxTransaction(orderId: string, request: TaxEstimateRequest): Promise<boolean> {
        // No-op for the basic V1 tax estimator
        return true;
    }
}

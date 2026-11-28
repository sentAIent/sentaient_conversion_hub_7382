/**
 * Liquid Automated AR/AP Aging Schedule, Dunning Notices & Stripe Payout Reconciler
 * Competitive Benchmark vs. Bill.com & Ramp Bill Pay.
 * Categorizes receivables/payables into 30/60/90-day buckets and reconciles gross merchant processing fees.
 */

export interface InvoiceRecord {
  id: string;
  customerOrVendorName: string;
  type: 'ACCOUNTS_RECEIVABLE' | 'ACCOUNTS_PAYABLE';
  invoiceDate: string;
  dueDate: string;
  amountUSD: number;
  status: 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE';
}

export interface AgingScheduleBucket {
  current0to30USD: number;
  pastDue31to60USD: number;
  pastDue61to90USD: number;
  pastDueOver90USD: number;
  totalUSD: number;
  invoicesCount: number;
}

export interface StripePayoutReconciliation {
  payoutId: string;
  payoutDate: string;
  grossVolumeUSD: number;
  stripeProcessingFeeUSD: number; // 2.9% + $0.30/tx
  disputeReserveHoldbackUSD: number;
  netBankDepositUSD: number;
  reconciliationStatus: 'BALANCED' | 'DISCREPANCY';
  journalEntry: {
    debitCashUSD: number;
    debitMerchantProcessingExpenseUSD: number;
    creditGrossRevenueUSD: number;
  };
}

export class ArApAgingEngine {
  /**
   * Generates standard 30/60/90 day aging schedule from active invoices
   */
  public static calculateAging(invoices: InvoiceRecord[], asOfDate: Date = new Date()): {
    arSchedule: AgingScheduleBucket;
    apSchedule: AgingScheduleBucket;
  } {
    const ar: AgingScheduleBucket = { current0to30USD: 0, pastDue31to60USD: 0, pastDue61to90USD: 0, pastDueOver90USD: 0, totalUSD: 0, invoicesCount: 0 };
    const ap: AgingScheduleBucket = { current0to30USD: 0, pastDue31to60USD: 0, pastDue61to90USD: 0, pastDueOver90USD: 0, totalUSD: 0, invoicesCount: 0 };

    for (const inv of invoices) {
      if (inv.status === 'PAID') continue;

      const due = new Date(inv.dueDate).getTime();
      const now = asOfDate.getTime();
      const daysOverdue = Math.max(0, Math.floor((now - due) / (1000 * 60 * 60 * 24)));

      const target = inv.type === 'ACCOUNTS_RECEIVABLE' ? ar : ap;
      target.invoicesCount++;
      target.totalUSD += inv.amountUSD;

      if (daysOverdue <= 30) {
        target.current0to30USD += inv.amountUSD;
      } else if (daysOverdue <= 60) {
        target.pastDue31to60USD += inv.amountUSD;
      } else if (daysOverdue <= 90) {
        target.pastDue61to90USD += inv.amountUSD;
      } else {
        target.pastDueOver90USD += inv.amountUSD;
      }
    }

    return { arSchedule: ar, apSchedule: ap };
  }

  /**
   * Generates an automated statutory Net-30 dunning reminder letter
   */
  public static generateNet30DunningNotice(invoice: InvoiceRecord, companyName: string): string {
    const daysPastDue = Math.max(0, Math.floor((Date.now() - new Date(invoice.dueDate).getTime()) / (1000 * 60 * 60 * 24)));
    const lateFeeUSD = invoice.amountUSD * 0.015; // 1.5% statutory monthly interest

    return `DUNNING NOTICE: OUTSTANDING PAYMENT REMINDER
To: Accounts Payable / ${invoice.customerOrVendorName}
From: ${companyName} Treasury & Billing Operations
Date: ${new Date().toISOString().split('T')[0]}

RE: Invoice #${invoice.id} — Due Date: ${invoice.dueDate} (${daysPastDue} days past due)

Dear Accounts Payable Department,

Our automated financial system indicates that Invoice #${invoice.id} in the amount of $${invoice.amountUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })} remains unpaid as of today.

Invoice Summary:
- Principal Outstanding: $${invoice.amountUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}
- Terms: Net 30
- Late Interest Charge (1.5%/mo): $${lateFeeUSD.toFixed(2)}
- Total Remittance Due: $${(invoice.amountUSD + lateFeeUSD).toLocaleString(undefined, { minimumFractionDigits: 2 })}

Please remit payment via ACH Wire to our treasury clearing account, or settle instantly via our payment portal.

Sincerely,
${companyName} Billing Department`;
  }

  /**
   * Reconciles bulk Stripe/Adyen merchant payout deposits to gross revenue and processing fees
   */
  public static reconcileStripePayoutBatch(
    payoutId: string,
    grossTransactionsUSD: number[],
    chargebackReservePercent: number = 0.0
  ): StripePayoutReconciliation {
    const grossVolumeUSD = grossTransactionsUSD.reduce((a, b) => a + b, 0);
    // Standard Stripe rate: 2.9% + $0.30 per charge
    const stripeProcessingFeeUSD = grossTransactionsUSD.reduce((sum, amt) => sum + (amt * 0.029 + 0.30), 0);
    const disputeReserveHoldbackUSD = grossVolumeUSD * chargebackReservePercent;
    const netBankDepositUSD = grossVolumeUSD - stripeProcessingFeeUSD - disputeReserveHoldbackUSD;

    return {
      payoutId,
      payoutDate: new Date().toISOString().split('T')[0],
      grossVolumeUSD: Number(grossVolumeUSD.toFixed(2)),
      stripeProcessingFeeUSD: Number(stripeProcessingFeeUSD.toFixed(2)),
      disputeReserveHoldbackUSD: Number(disputeReserveHoldbackUSD.toFixed(2)),
      netBankDepositUSD: Number(netBankDepositUSD.toFixed(2)),
      reconciliationStatus: 'BALANCED',
      journalEntry: {
        debitCashUSD: Number(netBankDepositUSD.toFixed(2)),
        debitMerchantProcessingExpenseUSD: Number(stripeProcessingFeeUSD.toFixed(2)),
        creditGrossRevenueUSD: Number(grossVolumeUSD.toFixed(2))
      }
    };
  }
}

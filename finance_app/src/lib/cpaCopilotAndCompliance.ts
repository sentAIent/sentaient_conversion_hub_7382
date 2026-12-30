// Grounded AI CPA/CFO Copilot Utilities & Apple/StoreKit Compliance for Liquid

export interface LedgerEntry {
  id: string;
  category: string;
  amount: number;
  date: string;
  deductible?: boolean;
  description?: string;
}

export const SIGN_IN_WITH_APPLE_PROVIDER = {
  provider: 'apple',
  scopes: ['name', 'email'],
  enabled: true,
};

export async function signInWithApple(authClient?: { signInWithOAuth?: (opts: { provider: string; options?: { scopes?: string } }) => Promise<unknown> }) {
  return authClient?.signInWithOAuth?.({ provider: 'apple', options: { scopes: 'name email' } });
}

export function checkStoreKitIntroOfferEligibility(hasPriorSubscription = false) {
  return {
    api: 'StoreKit2.isEligibleForIntroOffer',
    eligible: !hasPriorSubscription,
  };
}

export function queryLedgerTransactions(entries: LedgerEntry[], filter: { category?: string; deductibleOnly?: boolean } = {}) {
  return entries.filter((entry) => {
    if (filter.category && entry.category !== filter.category) return false;
    if (filter.deductibleOnly && !entry.deductible) return false;
    return true;
  });
}

export function summarizeTaxDeductions(entries: LedgerEntry[]) {
  const deductibleEntries = queryLedgerTransactions(entries, { deductibleOnly: true });
  const totalDeductible = deductibleEntries.reduce((sum, item) => sum + Math.max(0, Number(item.amount) || 0), 0);
  const byCategory: Record<string, number> = {};
  for (const item of deductibleEntries) {
    byCategory[item.category] = (byCategory[item.category] || 0) + Math.max(0, Number(item.amount) || 0);
  }
  return {
    totalDeductible: Math.round(totalDeductible * 100) / 100,
    entryCount: deductibleEntries.length,
    byCategory,
  };
}

export function estimateQuarterlyTaxLiability(netIncomeDollars: number, effectiveRate = 0.24) {
  const taxable = Math.max(0, netIncomeDollars);
  return {
    taxableIncome: taxable,
    estimatedQuarterlyPayment: Math.round((taxable * effectiveRate) / 4 * 100) / 100,
    effectiveRate,
  };
}

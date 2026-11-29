/**
 * Dynamic Chart of Accounts (COA) Hierarchy Engine
 * 
 * Provides production-grade General Ledger account management matching QuickBooks:
 * - 4-digit / 5-digit GAAP standard account numbering:
 *     1000-1999: Assets (Cash, AR, Inventory, Fixed Assets, Accumulated Depreciation)
 *     2000-2999: Liabilities (AP, Credit Cards, Accruals, Notes Payable)
 *     3000-3999: Equity (Common Stock, Retained Earnings, Distributions)
 *     4000-4999: Revenue (Operating Revenue, Subscriptions, Services)
 *     5000-5999: Cost of Goods Sold (Direct Costs, Hosting, Fulfillment)
 *     6000-7999: Operating Expenses (Payroll, Marketing, Rent, Travel, Meals 50%)
 *     8000-8999: Other Income / Expense (Interest, T-Bill Yield, Tax Expenses)
 * - Normal balance polarity enforcement (DEBIT vs. CREDIT).
 * - Multi-tiered parent/child hierarchy aggregation.
 */

export type AccountClassification = 
  | 'ASSET'
  | 'LIABILITY'
  | 'EQUITY'
  | 'REVENUE'
  | 'COGS'
  | 'EXPENSE'
  | 'OTHER_INCOME'
  | 'OTHER_EXPENSE';

export type AccountSubtype = 
  | 'CASH_AND_EQUIVALENTS'
  | 'ACCOUNTS_RECEIVABLE'
  | 'INVENTORY'
  | 'CURRENT_ASSET'
  | 'FIXED_ASSET'
  | 'ACCUMULATED_DEPRECIATION'
  | 'NON_CURRENT_ASSET'
  | 'ACCOUNTS_PAYABLE'
  | 'CREDIT_CARD'
  | 'PAYROLL_LIABILITY'
  | 'CURRENT_LIABILITY'
  | 'LONG_TERM_DEBT'
  | 'COMMON_STOCK'
  | 'ADDITIONAL_PAID_IN_CAPITAL'
  | 'RETAINED_EARNINGS'
  | 'OWNER_DISTRIBUTIONS'
  | 'OPERATING_REVENUE'
  | 'SERVICE_REVENUE'
  | 'COST_OF_GOODS_SOLD'
  | 'PAYROLL_EXPENSE'
  | 'MARKETING_EXPENSE'
  | 'FACILITIES_RENT'
  | 'SOFTWARE_HOSTING'
  | 'TRAVEL_MEALS'
  | 'INTEREST_INCOME'
  | 'TAX_EXPENSE';

export type NormalBalance = 'DEBIT' | 'CREDIT';

export interface ChartAccount {
  accountNumber: string;
  name: string;
  classification: AccountClassification;
  subtype: AccountSubtype;
  normalBalance: NormalBalance;
  parentAccountNumber?: string;
  description: string;
  currentBalanceUSD: number;
  isActive: boolean;
  isTaxDeductible: boolean;
  taxScheduleLineMapping?: string; // e.g. "Schedule C Line 8" or "Form 1120 Line 12"
}

export class ChartOfAccountsEngine {
  private accounts: Map<string, ChartAccount> = new Map();

  constructor(customAccounts?: ChartAccount[]) {
    if (customAccounts && customAccounts.length > 0) {
      customAccounts.forEach(acc => this.accounts.set(acc.accountNumber, acc));
    } else {
      this.loadStandardGaapTemplate();
    }
  }

  /**
   * Initializes standard institutional GAAP Chart of Accounts
   */
  public loadStandardGaapTemplate(): void {
    const standardAccounts: ChartAccount[] = [
      // 1000 - ASSETS
      { accountNumber: '1010', name: 'Operating Checking Account', classification: 'ASSET', subtype: 'CASH_AND_EQUIVALENTS', normalBalance: 'DEBIT', description: 'Primary commercial checking account', currentBalanceUSD: 1850000, isActive: true, isTaxDeductible: false },
      { accountNumber: '1020', name: 'Treasury Yield Reserves (Ondo/BENJI)', classification: 'ASSET', subtype: 'CASH_AND_EQUIVALENTS', normalBalance: 'DEBIT', description: 'Tokenized US Treasury holdings yielding 5.15%', currentBalanceUSD: 2400000, isActive: true, isTaxDeductible: false },
      { accountNumber: '1100', name: 'Accounts Receivable (AR)', classification: 'ASSET', subtype: 'ACCOUNTS_RECEIVABLE', normalBalance: 'DEBIT', description: 'Invoiced customer receivables', currentBalanceUSD: 345000, isActive: true, isTaxDeductible: false },
      { accountNumber: '1200', name: 'Allowance for Doubtful Accounts', classification: 'ASSET', subtype: 'CURRENT_ASSET', normalBalance: 'CREDIT', description: 'Contra-asset contra-AR', currentBalanceUSD: 15000, isActive: true, isTaxDeductible: false },
      { accountNumber: '1300', name: 'Prepaid Expenses & Subscriptions', classification: 'ASSET', subtype: 'CURRENT_ASSET', normalBalance: 'DEBIT', description: 'Prepaid annual software/insurance', currentBalanceUSD: 42000, isActive: true, isTaxDeductible: false },
      { accountNumber: '1500', name: 'Computer Equipment & Hardware', classification: 'ASSET', subtype: 'FIXED_ASSET', normalBalance: 'DEBIT', description: 'MacBooks, servers, and GPUs (5-yr MACRS)', currentBalanceUSD: 125000, isActive: true, isTaxDeductible: false },
      { accountNumber: '1510', name: 'Accumulated Depreciation - Computers', classification: 'ASSET', subtype: 'ACCUMULATED_DEPRECIATION', normalBalance: 'CREDIT', description: 'Contra-asset for computers', currentBalanceUSD: 45000, isActive: true, isTaxDeductible: false },
      { accountNumber: '1520', name: 'Office Furniture & Fixtures', classification: 'ASSET', subtype: 'FIXED_ASSET', normalBalance: 'DEBIT', description: 'Office fixtures (7-yr MACRS)', currentBalanceUSD: 38000, isActive: true, isTaxDeductible: false },
      { accountNumber: '1530', name: 'Accumulated Depreciation - Furniture', classification: 'ASSET', subtype: 'ACCUMULATED_DEPRECIATION', normalBalance: 'CREDIT', description: 'Contra-asset for furniture', currentBalanceUSD: 12000, isActive: true, isTaxDeductible: false },

      // 2000 - LIABILITIES
      { accountNumber: '2010', name: 'Accounts Payable (AP)', classification: 'LIABILITY', subtype: 'ACCOUNTS_PAYABLE', normalBalance: 'CREDIT', description: 'Vendor invoices due within 30 days', currentBalanceUSD: 98000, isActive: true, isTaxDeductible: false },
      { accountNumber: '2020', name: 'Corporate Credit Cards (Amex/Brex)', classification: 'LIABILITY', subtype: 'CREDIT_CARD', normalBalance: 'CREDIT', description: 'Outstanding virtual and physical card balances', currentBalanceUSD: 24500, isActive: true, isTaxDeductible: false },
      { accountNumber: '2100', name: 'Accrued Payroll & Bonuses', classification: 'LIABILITY', subtype: 'PAYROLL_LIABILITY', normalBalance: 'CREDIT', description: 'Earned but unpaid wages', currentBalanceUSD: 145000, isActive: true, isTaxDeductible: false },
      { accountNumber: '2200', name: 'Deferred Revenue (ASC 606)', classification: 'LIABILITY', subtype: 'CURRENT_LIABILITY', normalBalance: 'CREDIT', description: 'Unearned customer annual prepayments', currentBalanceUSD: 410000, isActive: true, isTaxDeductible: false },
      { accountNumber: '2500', name: 'Venture Debt / Term Loan', classification: 'LIABILITY', subtype: 'LONG_TERM_DEBT', normalBalance: 'CREDIT', description: 'Senior secured venture debt facility', currentBalanceUSD: 500000, isActive: true, isTaxDeductible: false },

      // 3000 - EQUITY
      { accountNumber: '3010', name: 'Common Stock ($0.0001 Par Value)', classification: 'EQUITY', subtype: 'COMMON_STOCK', normalBalance: 'CREDIT', description: 'Founder and employee issued common stock', currentBalanceUSD: 1000, isActive: true, isTaxDeductible: false },
      { accountNumber: '3020', name: 'Additional Paid-In Capital (APIC)', classification: 'EQUITY', subtype: 'ADDITIONAL_PAID_IN_CAPITAL', normalBalance: 'CREDIT', description: 'Capital paid in excess of par (SAFEs & Series A)', currentBalanceUSD: 3950000, isActive: true, isTaxDeductible: false },
      { accountNumber: '3050', name: 'Retained Earnings', classification: 'EQUITY', subtype: 'RETAINED_EARNINGS', normalBalance: 'CREDIT', description: 'Accumulated prior years net profits/losses', currentBalanceUSD: -480000, isActive: true, isTaxDeductible: false },
      { accountNumber: '3090', name: 'Shareholder Distributions / Draws', classification: 'EQUITY', subtype: 'OWNER_DISTRIBUTIONS', normalBalance: 'DEBIT', description: 'Dividends and pass-through owner draws', currentBalanceUSD: 0, isActive: true, isTaxDeductible: false },

      // 4000 - REVENUE
      { accountNumber: '4010', name: 'Enterprise SaaS Subscriptions', classification: 'REVENUE', subtype: 'OPERATING_REVENUE', normalBalance: 'CREDIT', description: 'Monthly & Annual recurring enterprise licenses', currentBalanceUSD: 3850000, isActive: true, isTaxDeductible: false, taxScheduleLineMapping: 'Schedule C Line 1 / Form 1120 Line 1a' },
      { accountNumber: '4020', name: 'Professional Services & Integrations', classification: 'REVENUE', subtype: 'SERVICE_REVENUE', normalBalance: 'CREDIT', description: 'Implementation and custom engineering fees', currentBalanceUSD: 350000, isActive: true, isTaxDeductible: false, taxScheduleLineMapping: 'Schedule C Line 1 / Form 1120 Line 1a' },

      // 5000 - COGS
      { accountNumber: '5010', name: 'Cloud Infrastructure (AWS/GCP/Vercel)', classification: 'COGS', subtype: 'COST_OF_GOODS_SOLD', normalBalance: 'DEBIT', description: 'Direct server and database operational costs', currentBalanceUSD: 245000, isActive: true, isTaxDeductible: true, taxScheduleLineMapping: 'Schedule C Line 4 / Form 1120 Line 2' },
      { accountNumber: '5020', name: 'Payment Processing Fees (Stripe/Circle)', classification: 'COGS', subtype: 'COST_OF_GOODS_SOLD', normalBalance: 'DEBIT', description: 'Interchange, wire, and minting fees', currentBalanceUSD: 68000, isActive: true, isTaxDeductible: true, taxScheduleLineMapping: 'Schedule C Line 4 / Form 1120 Line 2' },

      // 6000-7999 - OPERATING EXPENSES
      { accountNumber: '6010', name: 'Salaries & Wages - Engineering', classification: 'EXPENSE', subtype: 'PAYROLL_EXPENSE', normalBalance: 'DEBIT', description: 'Full-time software and research payroll', currentBalanceUSD: 1450000, isActive: true, isTaxDeductible: true, taxScheduleLineMapping: 'Schedule C Line 26 / Form 1120 Line 13' },
      { accountNumber: '6020', name: 'Salaries & Wages - Sales & G&A', classification: 'EXPENSE', subtype: 'PAYROLL_EXPENSE', normalBalance: 'DEBIT', description: 'Management, marketing, and sales payroll', currentBalanceUSD: 680000, isActive: true, isTaxDeductible: true, taxScheduleLineMapping: 'Schedule C Line 26 / Form 1120 Line 13' },
      { accountNumber: '6100', name: 'Contractors & 1099 Labor', classification: 'EXPENSE', subtype: 'PAYROLL_EXPENSE', normalBalance: 'DEBIT', description: 'External specialized engineering contractors', currentBalanceUSD: 185000, isActive: true, isTaxDeductible: true, taxScheduleLineMapping: 'Schedule C Line 11 / Form 1120 Line 26' },
      { accountNumber: '6200', name: 'Advertising & Performance Marketing', classification: 'EXPENSE', subtype: 'MARKETING_EXPENSE', normalBalance: 'DEBIT', description: 'Customer acquisition and search ads', currentBalanceUSD: 145000, isActive: true, isTaxDeductible: true, taxScheduleLineMapping: 'Schedule C Line 8 / Form 1120 Line 22' },
      { accountNumber: '6300', name: 'Office Rent & Utilities', classification: 'EXPENSE', subtype: 'FACILITIES_RENT', normalBalance: 'DEBIT', description: 'San Francisco HQ operating lease', currentBalanceUSD: 180000, isActive: true, isTaxDeductible: true, taxScheduleLineMapping: 'Schedule C Line 20b / Form 1120 Line 16' },
      { accountNumber: '6400', name: 'Software Licenses & Internal SaaS', classification: 'EXPENSE', subtype: 'SOFTWARE_HOSTING', normalBalance: 'DEBIT', description: 'Slack, GitHub, Figma, Notion', currentBalanceUSD: 85000, isActive: true, isTaxDeductible: true, taxScheduleLineMapping: 'Schedule C Line 18 / Form 1120 Line 26' },
      { accountNumber: '6500', name: 'Travel & Conferences', classification: 'EXPENSE', subtype: 'TRAVEL_MEALS', normalBalance: 'DEBIT', description: 'Flights and hotels for client presentations', currentBalanceUSD: 42000, isActive: true, isTaxDeductible: true, taxScheduleLineMapping: 'Schedule C Line 24a / Form 1120 Line 26' },
      { accountNumber: '6510', name: 'Business Meals (50% Deductible)', classification: 'EXPENSE', subtype: 'TRAVEL_MEALS', normalBalance: 'DEBIT', description: 'Client entertainment and team dinners (IRC 274(n))', currentBalanceUSD: 28000, isActive: true, isTaxDeductible: true, taxScheduleLineMapping: 'Schedule C Line 24b / Form 1120 Line 26' },
      { accountNumber: '6600', name: 'Depreciation & Amortization Expense', classification: 'EXPENSE', subtype: 'EXPENSE', normalBalance: 'DEBIT', description: 'Book depreciation on fixed assets and intangibles', currentBalanceUSD: 35000, isActive: true, isTaxDeductible: true, taxScheduleLineMapping: 'Schedule C Line 13 / Form 1120 Line 20' },

      // 8000 - OTHER INCOME / EXPENSE
      { accountNumber: '8010', name: 'Interest & Treasury Yield Income', classification: 'OTHER_INCOME', subtype: 'INTEREST_INCOME', normalBalance: 'CREDIT', description: 'Yield earned on T-Bills and money market funds', currentBalanceUSD: 125000, isActive: true, isTaxDeductible: false, taxScheduleLineMapping: 'Schedule C Line 6 / Form 1120 Line 5' },
      { accountNumber: '8050', name: 'Interest Expense on Debt Facility', classification: 'OTHER_EXPENSE', subtype: 'EXPENSE', normalBalance: 'DEBIT', description: 'Interest on venture debt loan (IRC 163(j))', currentBalanceUSD: 45000, isActive: true, isTaxDeductible: true, taxScheduleLineMapping: 'Schedule C Line 16b / Form 1120 Line 18' }
    ];

    this.accounts.clear();
    standardAccounts.forEach(acc => this.accounts.set(acc.accountNumber, acc));
  }

  public getAccount(accountNumber: string): ChartAccount | undefined {
    return this.accounts.get(accountNumber);
  }

  public getAllAccounts(): ChartAccount[] {
    return Array.from(this.accounts.values()).sort((a, b) => a.accountNumber.localeCompare(b.accountNumber));
  }

  public addAccount(account: ChartAccount): void {
    if (this.accounts.has(account.accountNumber)) {
      throw new Error(`Account number ${account.accountNumber} already exists in Chart of Accounts.`);
    }
    this.accounts.set(account.accountNumber, account);
  }

  public updateAccount(accountNumber: string, updates: Partial<ChartAccount>): void {
    const existing = this.accounts.get(accountNumber);
    if (!existing) {
      throw new Error(`Account ${accountNumber} not found.`);
    }
    this.accounts.set(accountNumber, { ...existing, ...updates });
  }

  public deleteAccount(accountNumber: string): boolean {
    return this.accounts.delete(accountNumber);
  }

  /**
   * Computes totals across high-level classifications
   */
  public getClassificationTotals(): Record<AccountClassification, number> {
    const totals: Record<AccountClassification, number> = {
      ASSET: 0,
      LIABILITY: 0,
      EQUITY: 0,
      REVENUE: 0,
      COGS: 0,
      EXPENSE: 0,
      OTHER_INCOME: 0,
      OTHER_EXPENSE: 0
    };

    for (const acc of this.accounts.values()) {
      if (!acc.isActive) continue;
      // Contra accounts have flipped normal balances
      if (acc.classification === 'ASSET') {
        totals.ASSET += acc.normalBalance === 'DEBIT' ? acc.currentBalanceUSD : -acc.currentBalanceUSD;
      } else if (acc.classification === 'LIABILITY') {
        totals.LIABILITY += acc.normalBalance === 'CREDIT' ? acc.currentBalanceUSD : -acc.currentBalanceUSD;
      } else if (acc.classification === 'EQUITY') {
        totals.EQUITY += acc.normalBalance === 'CREDIT' ? acc.currentBalanceUSD : -acc.currentBalanceUSD;
      } else {
        totals[acc.classification] += acc.currentBalanceUSD;
      }
    }

    return totals;
  }

  /**
   * Alias for getClassificationTotals
   */
  public calculateClassificationTotals(): Record<AccountClassification, number> {
    return this.getClassificationTotals();
  }

  /**
   * Verifies the fundamental accounting equation: Assets = Liabilities + Equity
   */
  public verifyAccountingEquation(): { isBalanced: boolean; totalAssets: number; totalLiabilitiesAndEquity: number; variance: number } {
    const totals = this.getClassificationTotals();
    
    // Net income = Revenue + Other Income - (COGS + Expense + Other Expense)
    const netIncome = (totals.REVENUE + totals.OTHER_INCOME) - (totals.COGS + totals.EXPENSE + totals.OTHER_EXPENSE);
    
    // Total Equity includes cumulative Retained Earnings plus Current Period Net Income
    const totalLiabilitiesAndEquity = totals.LIABILITY + totals.EQUITY + netIncome;
    const variance = Number(Math.abs(totals.ASSET - totalLiabilitiesAndEquity).toFixed(2));

    return {
      isBalanced: variance < 0.01,
      totalAssets: Number(totals.ASSET.toFixed(2)),
      totalLiabilitiesAndEquity: Number(totalLiabilitiesAndEquity.toFixed(2)),
      variance
    };
  }
}

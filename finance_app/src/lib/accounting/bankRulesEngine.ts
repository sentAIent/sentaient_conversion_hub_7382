/**
 * Automated Bank Rules & Categorization Engine
 * 
 * Provides QuickBooks-style automated classification rules:
 * - Multi-condition rule conjunction (ALL / ANY).
 * - Match criteria on description, merchant, transaction amount, and account.
 * - Actions: Assign General Ledger account, split allocations (e.g. 80% Biz / 20% Personal),
 *   assign tax schedule mappings, and auto-approve transactions.
 * - Priority-based deterministic rule execution.
 */

export interface RuleCondition {
  field: 'merchant' | 'description' | 'amount' | 'bankAccount';
  operator: 'contains' | 'equals' | 'startsWith' | 'matchesRegex' | 'greaterThan' | 'lessThan' | 'between';
  value: string | number | [number, number];
}

export interface SplitAllocation {
  accountNumber: string;
  accountName: string;
  percentage: number; // e.g. 80 for 80%
  memo?: string;
  isTaxDeductible: boolean;
}

export interface BankRule {
  id: string;
  name: string;
  priority: number; // Lower numbers execute first
  isEnabled: boolean;
  matchType: 'ALL' | 'ANY';
  conditions: RuleCondition[];
  targetAccountNumber: string;
  targetCategoryName: string;
  taxScheduleLineMapping?: string;
  splitAllocations?: SplitAllocation[];
  autoApprove: boolean;
  memoTemplate?: string;
}

export interface RawBankTransaction {
  id: string;
  date: string;
  merchant: string;
  description: string;
  amountUSD: number; // Positive = credit/deposit, Negative = debit/expense
  bankAccount: string;
}

export interface ProcessedRuleMatch {
  transactionId: string;
  matchedRuleId: string;
  matchedRuleName: string;
  primaryAccountNumber: string;
  primaryCategoryName: string;
  autoApproved: boolean;
  taxScheduleLineMapping?: string;
  splitPostings: {
    accountNumber: string;
    accountName: string;
    amountUSD: number;
    isTaxDeductible: boolean;
    memo: string;
  }[];
}

export class BankRulesEngine {
  private rules: BankRule[] = [];

  constructor(initialRules?: BankRule[]) {
    if (initialRules && initialRules.length > 0) {
      this.rules = [...initialRules];
    } else {
      this.loadStandardRules();
    }
  }

  public loadStandardRules(): void {
    this.rules = [
      {
        id: 'rule-aws',
        name: 'Cloud Hosting - AWS Infrastructure',
        priority: 10,
        isEnabled: true,
        matchType: 'ANY',
        conditions: [
          { field: 'merchant', operator: 'contains', value: 'Amazon Web Services' },
          { field: 'description', operator: 'contains', value: 'AWS.AMAZON.COM' }
        ],
        targetAccountNumber: '5010',
        targetCategoryName: 'Cloud Infrastructure (COGS)',
        taxScheduleLineMapping: 'Schedule C Line 4 / Form 1120 Line 2',
        autoApprove: true,
        memoTemplate: 'Monthly production cluster compute'
      },
      {
        id: 'rule-stripe-fees',
        name: 'Merchant Processing Fees - Stripe',
        priority: 20,
        isEnabled: true,
        matchType: 'ALL',
        conditions: [
          { field: 'merchant', operator: 'contains', value: 'Stripe' },
          { field: 'description', operator: 'contains', value: 'FEES' }
        ],
        targetAccountNumber: '5020',
        targetCategoryName: 'Payment Processing Fees (COGS)',
        taxScheduleLineMapping: 'Schedule C Line 4 / Form 1120 Line 2',
        autoApprove: true
      },
      {
        id: 'rule-client-revenue',
        name: 'Invoiced SaaS Client Payments',
        priority: 30,
        isEnabled: true,
        matchType: 'ALL',
        conditions: [
          { field: 'amount', operator: 'greaterThan', value: 0 },
          { field: 'description', operator: 'contains', value: 'STRIPE PAYOUT' }
        ],
        targetAccountNumber: '4010',
        targetCategoryName: 'Enterprise SaaS Subscriptions',
        taxScheduleLineMapping: 'Schedule C Line 1 / Form 1120 Line 1a',
        autoApprove: true
      },
      {
        id: 'rule-uber-mixed',
        name: 'Ground Transit & Rideshare (80/20 Business Split)',
        priority: 40,
        isEnabled: true,
        matchType: 'ANY',
        conditions: [
          { field: 'merchant', operator: 'contains', value: 'Uber' },
          { field: 'merchant', operator: 'contains', value: 'Lyft' }
        ],
        targetAccountNumber: '6500',
        targetCategoryName: 'Travel & Local Transit',
        taxScheduleLineMapping: 'Schedule C Line 24a / Form 1120 Line 26',
        splitAllocations: [
          { accountNumber: '6500', accountName: 'Travel & Conferences (Business)', percentage: 80, isTaxDeductible: true, memo: '80% Business Travel' },
          { accountNumber: '3090', accountName: 'Owner Distributions (Personal)', percentage: 20, isTaxDeductible: false, memo: '20% Non-deductible Personal Transit' }
        ],
        autoApprove: false,
        memoTemplate: 'Rideshare with 80% business deduction allocation'
      },
      {
        id: 'rule-cellular-mixed',
        name: 'Mobile Phone & Internet (80/20 Business Split)',
        priority: 45,
        isEnabled: true,
        matchType: 'ANY',
        conditions: [
          { field: 'merchant', operator: 'contains', value: 'Verizon' },
          { field: 'merchant', operator: 'contains', value: 'AT&T' },
          { field: 'description', operator: 'contains', value: 'CELLULAR' }
        ],
        targetAccountNumber: '6400',
        targetCategoryName: 'Software, Comms & Internet',
        taxScheduleLineMapping: 'Schedule C Line 27a / Form 1120 Line 26',
        splitAllocations: [
          { accountNumber: '6400', accountName: 'Communications (80% Business)', percentage: 80, isTaxDeductible: true, memo: '80% Business Mobile & Fiber' },
          { accountNumber: '3090', accountName: 'Owner Distributions (20% Personal)', percentage: 20, isTaxDeductible: false, memo: '20% Non-deductible Personal Use' }
        ],
        autoApprove: false,
        memoTemplate: 'Cellular and high-speed data allocation'
      },
      {
        id: 'rule-client-dinners',
        name: 'Client Business Meals (50% IRC 274(n) Limit)',
        priority: 50,
        isEnabled: true,
        matchType: 'ANY',
        conditions: [
          { field: 'merchant', operator: 'contains', value: 'Sweetgreen' },
          { field: 'merchant', operator: 'contains', value: 'Chipotle' },
          { field: 'merchant', operator: 'contains', value: 'Starbucks' }
        ],
        targetAccountNumber: '6510',
        targetCategoryName: 'Business Meals (50% Deductible)',
        taxScheduleLineMapping: 'Schedule C Line 24b / Form 1120 Line 26',
        autoApprove: false
      }
    ];
  }

  public getRules(): BankRule[] {
    return [...this.rules].sort((a, b) => a.priority - b.priority);
  }

  public addRule(rule: BankRule): void {
    this.rules.push(rule);
  }

  public deleteRule(ruleId: string): boolean {
    const idx = this.rules.findIndex(r => r.id === ruleId);
    if (idx !== -1) {
      this.rules.splice(idx, 1);
      return true;
    }
    return false;
  }

  /**
   * Evaluates a single condition against a transaction
   */
  private evaluateCondition(cond: RuleCondition, tx: RawBankTransaction): boolean {
    let targetStr = '';
    let targetNum = 0;

    if (cond.field === 'merchant') targetStr = tx.merchant.toLowerCase();
    else if (cond.field === 'description') targetStr = tx.description.toLowerCase();
    else if (cond.field === 'bankAccount') targetStr = tx.bankAccount.toLowerCase();
    else if (cond.field === 'amount') targetNum = tx.amountUSD;

    const valStr = typeof cond.value === 'string' ? cond.value.toLowerCase() : '';
    const valNum = typeof cond.value === 'number' ? cond.value : 0;

    switch (cond.operator) {
      case 'contains':
        return targetStr.includes(valStr);
      case 'equals':
        return typeof cond.value === 'number' ? targetNum === valNum : targetStr === valStr;
      case 'startsWith':
        return targetStr.startsWith(valStr);
      case 'matchesRegex':
        try {
          return new RegExp(String(cond.value), 'i').test(targetStr);
        } catch {
          return false;
        }
      case 'greaterThan':
        return targetNum > valNum;
      case 'lessThan':
        return targetNum < valNum;
      case 'between':
        if (Array.isArray(cond.value)) {
          return targetNum >= cond.value[0] && targetNum <= cond.value[1];
        }
        return false;
      default:
        return false;
    }
  }

  /**
   * Applies rules in priority order against a transaction
   */
  public matchTransaction(tx: RawBankTransaction): ProcessedRuleMatch | null {
    const sortedRules = this.getRules().filter(r => r.isEnabled);

    for (const rule of sortedRules) {
      let isMatch = false;

      if (rule.matchType === 'ALL') {
        isMatch = rule.conditions.every(c => this.evaluateCondition(c, tx));
      } else {
        isMatch = rule.conditions.some(c => this.evaluateCondition(c, tx));
      }

      if (isMatch) {
        const absAmount = Math.abs(tx.amountUSD);
        let splitPostings: ProcessedRuleMatch['splitPostings'] = [];

        if (rule.splitAllocations && rule.splitAllocations.length > 0) {
          splitPostings = rule.splitAllocations.map(alloc => ({
            accountNumber: alloc.accountNumber,
            accountName: alloc.accountName,
            amountUSD: Number((absAmount * (alloc.percentage / 100)).toFixed(2)),
            isTaxDeductible: alloc.isTaxDeductible,
            memo: alloc.memo || rule.memoTemplate || tx.description
          }));
        } else {
          splitPostings = [
            {
              accountNumber: rule.targetAccountNumber,
              accountName: rule.targetCategoryName,
              amountUSD: absAmount,
              isTaxDeductible: true,
              memo: rule.memoTemplate || tx.description
            }
          ];
        }

        return {
          transactionId: tx.id,
          matchedRuleId: rule.id,
          matchedRuleName: rule.name,
          primaryAccountNumber: rule.targetAccountNumber,
          primaryCategoryName: rule.targetCategoryName,
          autoApproved: rule.autoApprove,
          taxScheduleLineMapping: rule.taxScheduleLineMapping,
          splitPostings
        };
      }
    }

    return null;
  }

  /**
   * Alias for getRules
   */
  public getAllRules(): BankRule[] {
    return this.getRules();
  }

  /**
   * Alias for matchTransaction
   */
  public evaluateTransaction(tx: RawBankTransaction): ProcessedRuleMatch | null {
    return this.matchTransaction(tx);
  }
}

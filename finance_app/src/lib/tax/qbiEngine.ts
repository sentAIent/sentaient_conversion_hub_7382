/**
 * IRC Section 199A Qualified Business Income (QBI) Deduction Engine
 * 
 * Implements the 20% pass-through tax deduction under the Tax Cuts and Jobs Act:
 * - 20% QBI calculation across Schedule C, S-Corp (K-1 Box 1), and Partnership (K-1 Box 1).
 * - Statutory taxable income threshold phase-in bands (2024):
 *     Single / HOH: $191,950 – $241,950 ($50k phase-in)
 *     Married Filing Jointly: $383,900 – $483,900 ($100k phase-in)
 * - Specified Service Trade or Business (SSTB) exclusions (Health, Law, Accounting, Consulting, Finance).
 * - W-2 Wage and Capital (UBIA) limitation formula:
 *     Greater of (50% W-2 wages) OR (25% W-2 wages + 2.5% UBIA).
 */

export interface QbiEvaluationInput {
  taxYear: number;
  filingStatus: 'SINGLE' | 'MARRIED_FILING_JOINTLY' | 'HEAD_OF_HOUSEHOLD';
  taxableIncomeBeforeQbi: number;
  netCapitalGains: number; // Long-term capital gains + qualified dividends
  qualifiedBusinessIncome: number; // Net domestic trade or business income
  w2WagesPaidByBusiness: number; // Shareholder / business W-2 wages
  ubiaQualifiedProperty: number; // Unadjusted basis of tangible depreciable property
  isSpecifiedServiceTradeOrBusiness: boolean; // SSTB flag
}

export interface QbiEvaluationReport {
  taxYear: number;
  filingStatus: string;
  initial20PercentQbiUSD: number;
  overallCapitalGainLimitUSD: number;

  statutoryThresholdLowerUSD: number;
  statutoryThresholdUpperUSD: number;
  isInPhaseinRange: boolean;
  isAboveUpperThreshold: boolean;

  w2WageLimitUSD: number;
  w2AndUbiaLimitUSD: number;
  greaterWageCapitalLimitUSD: number;

  sstbDisallowanceReductionUSD: number;
  wageLimitReductionUSD: number;

  finalQbiDeductionAllowedUSD: number;
  effectiveTaxSavingsEstimateUSD: number; // Based on top marginal bracket
  auditRationale: string;
}

export class QbiEngine {
  // 2024 Statutory Thresholds
  public static readonly THRESHOLDS_2024 = {
    SINGLE: { lower: 191950, upper: 241950, window: 50000 },
    HEAD_OF_HOUSEHOLD: { lower: 191950, upper: 241950, window: 50000 },
    MARRIED_FILING_JOINTLY: { lower: 383900, upper: 483900, window: 100000 }
  };

  /**
   * Evaluates Section 199A deduction eligibility and statutory limitations
   */
  public static calculateQbiDeduction(input: QbiEvaluationInput): QbiEvaluationReport {
    if (input.qualifiedBusinessIncome <= 0) {
      return {
        taxYear: input.taxYear,
        filingStatus: input.filingStatus,
        initial20PercentQbiUSD: 0,
        overallCapitalGainLimitUSD: 0,
        statutoryThresholdLowerUSD: 0,
        statutoryThresholdUpperUSD: 0,
        isInPhaseinRange: false,
        isAboveUpperThreshold: false,
        w2WageLimitUSD: 0,
        w2AndUbiaLimitUSD: 0,
        greaterWageCapitalLimitUSD: 0,
        sstbDisallowanceReductionUSD: 0,
        wageLimitReductionUSD: 0,
        finalQbiDeductionAllowedUSD: 0,
        effectiveTaxSavingsEstimateUSD: 0,
        auditRationale: 'QBI is zero or negative. No Section 199A deduction available.'
      };
    }

    const bounds = QbiEngine.THRESHOLDS_2024[input.filingStatus] || QbiEngine.THRESHOLDS_2024.SINGLE;
    const taxableInc = input.taxableIncomeBeforeQbi;

    // 1. Initial 20% component
    const initial20PctQbi = Number((input.qualifiedBusinessIncome * 0.20).toFixed(2));

    // 2. Overall limitation: 20% of (Taxable Income - Net Capital Gains)
    const netOrdinaryTaxable = Math.max(0, taxableInc - input.netCapitalGains);
    const overallCapLimit = Number((netOrdinaryTaxable * 0.20).toFixed(2));

    // 3. Wage / Capital Limits
    const limit50Wage = Number((input.w2WagesPaidByBusiness * 0.50).toFixed(2));
    const limit25WagePlusUbia = Number(((input.w2WagesPaidByBusiness * 0.25) + (input.ubiaQualifiedProperty * 0.025)).toFixed(2));
    const greaterWageCapital = Math.max(limit50Wage, limit25WagePlusUbia);

    let finalDeduction = initial20PctQbi;
    let sstbReduction = 0;
    let wageReduction = 0;
    let rationale = '';

    const isBelowLower = taxableInc <= bounds.lower;
    const isInPhasein = taxableInc > bounds.lower && taxableInc <= bounds.upper;
    const isAboveUpper = taxableInc > bounds.upper;

    if (isBelowLower) {
      // Full deduction allowed (even for SSTBs)
      finalDeduction = Math.min(initial20PctQbi, overallCapLimit);
      rationale = 'Taxable income is below statutory threshold. Full 20% QBI deduction allowed without wage or SSTB limitations.';
    } else if (isAboveUpper) {
      if (input.isSpecifiedServiceTradeOrBusiness) {
        // Complete disallowance for SSTB
        finalDeduction = 0;
        sstbReduction = initial20PctQbi;
        rationale = 'Taxable income exceeds upper threshold for a Specified Service Trade or Business (SSTB). Section 199A deduction is completely disallowed.';
      } else {
        // Non-SSTB subject to full W-2 wage / UBIA limitation
        finalDeduction = Math.min(initial20PctQbi, greaterWageCapital, overallCapLimit);
        wageReduction = Number(Math.max(0, initial20PctQbi - greaterWageCapital).toFixed(2));
        rationale = `Taxable income exceeds threshold. Deduction limited by W-2 wages and UBIA capital limit ($${greaterWageCapital.toLocaleString()}).`;
      }
    } else if (isInPhasein) {
      const phaseinRatio = (taxableInc - bounds.lower) / bounds.window;

      if (input.isSpecifiedServiceTradeOrBusiness) {
        // Applicable percentage phases out
        const applicablePct = 1.0 - phaseinRatio;
        const reducedQbi = input.qualifiedBusinessIncome * applicablePct;
        const reducedWageLimit = greaterWageCapital * applicablePct;
        const phasedInitial = reducedQbi * 0.20;
        finalDeduction = Math.min(phasedInitial, Math.max(reducedWageLimit, phasedInitial * (1 - phaseinRatio)));
        sstbReduction = Number((initial20PctQbi - finalDeduction).toFixed(2));
        rationale = `Taxable income is within the phase-in window for an SSTB. Partial deduction allowed (${(applicablePct * 100).toFixed(1)}% applicable percentage).`;
      } else {
        // Non-SSTB wage limit phase-in
        if (initial20PctQbi > greaterWageCapital) {
          const excess = initial20PctQbi - greaterWageCapital;
          wageReduction = Number((excess * phaseinRatio).toFixed(2));
          finalDeduction = initial20PctQbi - wageReduction;
        }
        finalDeduction = Math.min(finalDeduction, overallCapLimit);
        rationale = 'Taxable income is within the phase-in window. W-2 wage limitation partially phased in.';
      }
    }

    finalDeduction = Number(Math.max(0, finalDeduction).toFixed(2));
    const effectiveSavings = Number((finalDeduction * 0.37).toFixed(2)); // Approx 37% top bracket

    return {
      taxYear: input.taxYear,
      filingStatus: input.filingStatus,
      initial20PercentQbiUSD: initial20PctQbi,
      overallCapitalGainLimitUSD: overallCapLimit,
      statutoryThresholdLowerUSD: bounds.lower,
      statutoryThresholdUpperUSD: bounds.upper,
      isInPhaseinRange: isInPhasein,
      isAboveUpperThreshold: isAboveUpper,
      w2WageLimitUSD: limit50Wage,
      w2AndUbiaLimitUSD: limit25WagePlusUbia,
      greaterWageCapitalLimitUSD: greaterWageCapital,
      sstbDisallowanceReductionUSD: sstbReduction,
      wageLimitReductionUSD: wageReduction,
      finalQbiDeductionAllowedUSD: finalDeduction,
      effectiveTaxSavingsEstimateUSD: effectiveSavings,
      auditRationale: rationale
    };
  }
}

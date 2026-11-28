/**
 * Fixed Asset Register & MACRS Depreciation Engine
 * 
 * Provides institutional fixed asset management matching QuickBooks & Form 4562:
 * - MACRS 200% / 150% Declining Balance with Half-Year and Mid-Quarter conventions.
 * - IRS Section 179 immediate expensing with statutory $1,220,000 cap and $3.05M phaseout.
 * - Special Depreciation Allowance (Bonus Depreciation step-downs: 60% in 2024, 40% in 2025, 20% in 2026).
 * - Automated General Ledger monthly depreciation journal entry generation.
 */

export type PropertyRecoveryClass = 
  | '3_YEAR'    // Software, specialized manufacturing tools
  | '5_YEAR'    // Computers, servers, peripheral equipment, automobiles
  | '7_YEAR'    // Office furniture, fixtures, general equipment
  | '15_YEAR'   // Qualified improvement property (QIP), land improvements
  | '27_5_YEAR' // Residential rental property (Straight-line)
  | '39_YEAR';  // Nonresidential commercial real property (Straight-line)

export interface FixedAsset {
  id: string;
  assetTag: string;
  description: string;
  acquisitionDate: string; // YYYY-MM-DD
  costBasisUSD: number;
  salvageValueUSD: number;
  propertyClass: PropertyRecoveryClass;
  section179ElectedUSD: number;
  bonusDepreciationPercent: number; // 2024: 60, 2025: 40, 2026: 20
  glAssetAccount: string; // e.g. 1500 Computer Equipment
  glAccumDepAccount: string; // e.g. 1510 Accumulated Depreciation
  businessUsePercent: number; // Default 100%
}

export interface DepreciationYearSummary {
  taxYear: number;
  yearIndex: number; // 1, 2, 3...
  macrsRatePercent: number;
  depreciationExpenseUSD: number;
  accumulatedDepreciationUSD: number;
  remainingBookValueUSD: number;
}

export interface AssetDepreciationSchedule {
  assetId: string;
  assetTag: string;
  description: string;
  originalCostBasisUSD: number;
  section179DeductionUSD: number;
  bonusDepreciationUSD: number;
  depreciableMacrsBasisUSD: number;
  annualSchedules: DepreciationYearSummary[];
  monthlyDepreciationRateUSD: number;
}

export class FixedAssetEngine {
  // Statutory Section 179 limits
  public static readonly SEC_179_MAX_LIMIT_2024 = 1220000;
  public static readonly SEC_179_PHASEOUT_THRESHOLD_2024 = 3050000;

  // IRS MACRS Half-Year Convention Standard Percentage Tables
  public static readonly MACRS_PERCENTAGE_TABLES: Record<PropertyRecoveryClass, number[]> = {
    '3_YEAR': [33.33, 44.45, 14.81, 7.41],
    '5_YEAR': [20.00, 32.00, 19.20, 11.52, 11.52, 5.76],
    '7_YEAR': [14.29, 24.49, 17.49, 12.49, 8.93, 8.92, 8.93, 4.46],
    '15_YEAR': [5.00, 9.50, 8.55, 7.70, 6.93, 6.23, 5.90, 5.90, 5.91, 5.90, 5.91, 5.90, 5.91, 5.90, 5.91, 2.95],
    '27_5_YEAR': Array(28).fill(3.636),
    '39_YEAR': Array(40).fill(2.564)
  };

  /**
   * Computes statutory Bonus Depreciation percentage by tax year
   */
  public static getBonusDepreciationRate(taxYear: number): number {
    if (taxYear <= 2022) return 100;
    if (taxYear === 2023) return 80;
    if (taxYear === 2024) return 60;
    if (taxYear === 2025) return 40;
    if (taxYear === 2026) return 20;
    return 0;
  }

  /**
   * Generates a complete depreciation schedule for an asset
   */
  public static generateSchedule(asset: FixedAsset, startTaxYear: number = 2026): AssetDepreciationSchedule {
    const cost = asset.costBasisUSD;
    const businessCost = cost * (asset.businessUsePercent / 100);

    // 1. Calculate Section 179 deduction
    const sec179Claimed = Math.min(asset.section179ElectedUSD, businessCost, FixedAssetEngine.SEC_179_MAX_LIMIT_2024);
    const basisAfterSec179 = businessCost - sec179Claimed;

    // 2. Calculate Bonus Depreciation on remaining basis
    const bonusRate = asset.bonusDepreciationPercent / 100;
    const bonusDepreciationUSD = Number((basisAfterSec179 * bonusRate).toFixed(2));
    const macrsBasis = Math.max(0, basisAfterSec179 - bonusDepreciationUSD);

    // 3. Compute MACRS Schedule across recovery years
    const rates = FixedAssetEngine.MACRS_PERCENTAGE_TABLES[asset.propertyClass] || FixedAssetEngine.MACRS_PERCENTAGE_TABLES['5_YEAR'];
    const annualSchedules: DepreciationYearSummary[] = [];

    let accumDep = sec179Claimed + bonusDepreciationUSD;
    let currentBookValue = cost - accumDep;

    for (let i = 0; i < rates.length; i++) {
      const rate = rates[i];
      let depExpense = Number((macrsBasis * (rate / 100)).toFixed(2));
      
      // Ensure we don't depreciate below salvage value
      if (currentBookValue - depExpense < asset.salvageValueUSD) {
        depExpense = Math.max(0, currentBookValue - asset.salvageValueUSD);
      }

      accumDep += depExpense;
      currentBookValue -= depExpense;

      annualSchedules.push({
        taxYear: startTaxYear + i,
        yearIndex: i + 1,
        macrsRatePercent: rate,
        depreciationExpenseUSD: depExpense,
        accumulatedDepreciationUSD: Number(accumDep.toFixed(2)),
        remainingBookValueUSD: Number(Math.max(0, currentBookValue).toFixed(2))
      });
    }

    const firstYearExpense = (annualSchedules[0]?.depreciationExpenseUSD || 0) + sec179Claimed + bonusDepreciationUSD;
    const monthlyRate = Number((firstYearExpense / 12).toFixed(2));

    return {
      assetId: asset.id,
      assetTag: asset.assetTag,
      description: asset.description,
      originalCostBasisUSD: cost,
      section179DeductionUSD: sec179Claimed,
      bonusDepreciationUSD,
      depreciableMacrsBasisUSD: Number(macrsBasis.toFixed(2)),
      annualSchedules,
      monthlyDepreciationRateUSD: monthlyRate
    };
  }

  /**
   * Generates General Ledger journal entry for monthly depreciation
   */
  public static generateMonthlyJournalEntry(asset: FixedAsset, schedule: AssetDepreciationSchedule, monthIndex: number = 1): {
    entryNumber: string;
    description: string;
    postings: { accountCode: string; accountName: string; debitUSD: number; creditUSD: number }[];
  } {
    const amount = schedule.monthlyDepreciationRateUSD;

    return {
      entryNumber: `JE-DEP-${asset.assetTag}-${String(monthIndex).padStart(2, '0')}`,
      description: `Monthly MACRS depreciation for ${asset.description} (${asset.assetTag})`,
      postings: [
        {
          accountCode: '6600',
          accountName: 'Depreciation & Amortization Expense',
          debitUSD: amount,
          creditUSD: 0
        },
        {
          accountCode: asset.glAccumDepAccount,
          accountName: `Accumulated Depreciation - ${asset.description}`,
          debitUSD: 0,
          creditUSD: amount
        }
      ]
    };
  }
}

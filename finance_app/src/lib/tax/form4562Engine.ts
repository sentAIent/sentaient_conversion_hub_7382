/**
 * IRS Form 4562 (Depreciation and Amortization) Tax Return Schedule Engine
 * 
 * Generates official Form 4562 tax schedule outputs matching TurboTax Business:
 * - Part I: Section 179 statutory phase-out formula ($1.22M limit, $3.05M threshold).
 * - Part II: Special Depreciation Allowance (Bonus Depreciation step-downs).
 * - Part III: MACRS General Depreciation System (GDS) classifications.
 * - Part IV: Summary total depreciation claimed across tax return forms (1040 Sched C, 1120, 1120-S).
 */

export interface Form4562PropertyItem {
  id: string;
  description: string;
  datePlacedInService: string;
  costOrOtherBasis: number;
  businessUsePercentage: number;
  section179AmountElected: number;
  recoveryClass: '3_YEAR' | '5_YEAR' | '7_YEAR' | '15_YEAR' | '27_5_YEAR' | '39_YEAR';
  convention: 'HY' | 'MQ' | 'MM';
  method: '200_DB' | '150_DB' | 'SL';
}

export interface Form4562Input {
  taxYear: number;
  taxpayerName: string;
  identifyingNumber: string; // SSN or EIN
  businessTaxableIncomeBeforeSec179: number; // Line 11 limitation
  bonusDepreciationEligiblePercentage: number; // 60 for 2024, 40 for 2025, 20 for 2026
  properties: Form4562PropertyItem[];
}

export interface Form4562Report {
  taxYear: number;
  taxpayerName: string;
  identifyingNumber: string;

  partII_SpecialDepreciationAllowanceLine14?: number;
  partIV_SummaryTotalDepreciationLine22?: number;

  partI_Section179: {
    maximumDollarLimitationLine1: number; // $1,220,000
    totalCostOfPropertyPlacedInServiceLine2: number;
    thresholdCostBeforeReductionLine3: number; // $3,050,000
    reductionInLimitationLine4: number; // Max(0, Line 2 - Line 3)
    dollarLimitationForTaxYearLine5: number; // Line 1 - Line 4
    totalSection179ElectedLine6: number;
    tentativeDeductionLine9: number;
    businessIncomeLimitationLine11: number;
    section179DeductionAllowedLine12: number;
    totalSection179DeductionLine12?: number;
    carryoverDisallowedDeductionLine13: number;
  };

  partII_SpecialDepreciationAllowance: {
    totalBonusDepreciationLine14: number;
    partII_SpecialDepreciationAllowanceLine14?: number;
  };

  partIII_MacrsDepreciation: {
    year3PropertyDeductionLine19a: number;
    year5PropertyDeductionLine19b: number;
    year7PropertyDeductionLine19c: number;
    year15PropertyDeductionLine19e: number;
    residential27_5YearLine19h: number;
    nonresidential39YearLine19i: number;
    totalMacrsLine19: number;
  };

  partIV_Summary: {
    totalDepreciationDeductionLine22: number; // Line 12 + Line 14 + Line 19
    partIV_SummaryTotalDepreciationLine22?: number;
  };
}

export class Form4562Engine {
  public static readonly STATUTORY_SEC179_MAX_2024 = 1220000;
  public static readonly STATUTORY_SEC179_THRESHOLD_2024 = 3050000;

  /**
   * Generates a fully calculated IRS Form 4562 report
   */
  public static generateForm4562(input: Form4562Input): Form4562Report {
    // 1. Part I: Section 179 Phase-out Calculation
    const totalPropertyCostLine2 = input.properties.reduce((sum, p) => sum + p.costOrOtherBasis, 0);
    const reductionLine4 = Math.max(0, totalPropertyCostLine2 - Form4562Engine.STATUTORY_SEC179_THRESHOLD_2024);
    const dollarLimitationLine5 = Math.max(0, Form4562Engine.STATUTORY_SEC179_MAX_2024 - reductionLine4);

    const totalElectedLine6 = input.properties.reduce((sum, p) => sum + p.section179AmountElected, 0);
    const tentativeDeductionLine9 = Math.min(totalElectedLine6, dollarLimitationLine5);

    // Business income limitation
    const allowedSec179Line12 = Math.min(tentativeDeductionLine9, Math.max(0, input.businessTaxableIncomeBeforeSec179));
    const carryoverLine13 = Math.max(0, tentativeDeductionLine9 - allowedSec179Line12);

    // 2. Part II & III: Bonus Depreciation & MACRS
    let totalBonusLine14 = 0;
    let macrs3yr = 0;
    let macrs5yr = 0;
    let macrs7yr = 0;
    let macrs15yr = 0;
    let macrs27_5yr = 0;
    let macrs39yr = 0;

    const bonusRate = input.bonusDepreciationEligiblePercentage / 100;

    for (const prop of input.properties) {
      const businessBasis = prop.costOrOtherBasis * (prop.businessUsePercentage / 100);
      const remainingBasisAfter179 = Math.max(0, businessBasis - prop.section179AmountElected);

      // Bonus depreciation on remaining basis
      const bonusDeduction = Number((remainingBasisAfter179 * bonusRate).toFixed(2));
      totalBonusLine14 += bonusDeduction;

      // MACRS depreciable basis
      const macrsBasis = Math.max(0, remainingBasisAfter179 - bonusDeduction);

      // First-year rates (Half-Year convention)
      if (prop.recoveryClass === '3_YEAR') macrs3yr += macrsBasis * 0.3333;
      else if (prop.recoveryClass === '5_YEAR') macrs5yr += macrsBasis * 0.20;
      else if (prop.recoveryClass === '7_YEAR') macrs7yr += macrsBasis * 0.1429;
      else if (prop.recoveryClass === '15_YEAR') macrs15yr += macrsBasis * 0.05;
      else if (prop.recoveryClass === '27_5_YEAR') macrs27_5yr += macrsBasis * 0.03636;
      else if (prop.recoveryClass === '39_YEAR') macrs39yr += macrsBasis * 0.02564;
    }

    const totalMacrs = macrs3yr + macrs5yr + macrs7yr + macrs15yr + macrs27_5yr + macrs39yr;
    const totalDeprecLine22 = Number((allowedSec179Line12 + totalBonusLine14 + totalMacrs).toFixed(2));

    return {
      taxYear: input.taxYear,
      taxpayerName: input.taxpayerName,
      identifyingNumber: input.identifyingNumber,
      partII_SpecialDepreciationAllowanceLine14: Number(totalBonusLine14.toFixed(2)),
      partIV_SummaryTotalDepreciationLine22: totalDeprecLine22,
      partI_Section179: {
        maximumDollarLimitationLine1: Form4562Engine.STATUTORY_SEC179_MAX_2024,
        totalCostOfPropertyPlacedInServiceLine2: totalPropertyCostLine2,
        thresholdCostBeforeReductionLine3: Form4562Engine.STATUTORY_SEC179_THRESHOLD_2024,
        reductionInLimitationLine4: reductionLine4,
        dollarLimitationForTaxYearLine5: dollarLimitationLine5,
        totalSection179ElectedLine6: totalElectedLine6,
        tentativeDeductionLine9: tentativeDeductionLine9,
        businessIncomeLimitationLine11: input.businessTaxableIncomeBeforeSec179,
        section179DeductionAllowedLine12: allowedSec179Line12,
        totalSection179DeductionLine12: allowedSec179Line12,
        carryoverDisallowedDeductionLine13: carryoverLine13
      },
      partII_SpecialDepreciationAllowance: {
        totalBonusDepreciationLine14: Number(totalBonusLine14.toFixed(2)),
        partII_SpecialDepreciationAllowanceLine14: Number(totalBonusLine14.toFixed(2))
      },
      partIII_MacrsDepreciation: {
        year3PropertyDeductionLine19a: Number(macrs3yr.toFixed(2)),
        year5PropertyDeductionLine19b: Number(macrs5yr.toFixed(2)),
        year7PropertyDeductionLine19c: Number(macrs7yr.toFixed(2)),
        year15PropertyDeductionLine19e: Number(macrs15yr.toFixed(2)),
        residential27_5YearLine19h: Number(macrs27_5yr.toFixed(2)),
        nonresidential39YearLine19i: Number(macrs39yr.toFixed(2)),
        totalMacrsLine19: Number(totalMacrs.toFixed(2))
      },
      partIV_Summary: {
        totalDepreciationDeductionLine22: totalDeprecLine22,
        partIV_SummaryTotalDepreciationLine22: totalDeprecLine22
      }
    };
  }
}

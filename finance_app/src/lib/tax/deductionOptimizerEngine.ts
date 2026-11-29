/**
 * Guided Tax Deduction Optimizer & Strategy Comparison Engine
 * 
 * Implements interactive deduction optimization matching TurboTax:
 * 1. Vehicle Deduction: Standard IRS Mileage Rate (67¢/mi) vs. Actual Expenses (Gas, Insurance, Depreciation).
 * 2. Home Office Deduction: Simplified Method ($5.00/sq ft up to 300 sq ft = $1,500) vs. Form 8829 Actual Expenses.
 * 3. Self-Employed Health Insurance: Above-the-line deduction (Line 17 Form 1040 Sched 1) capped at net profit.
 * 4. Retirement Optimization: SEP-IRA vs Solo 401(k) maximum contribution limits ($69,000 statutory cap for 2024).
 */

export interface VehicleComparisonInput {
  businessMiles: number;
  commutingMiles: number;
  personalMiles: number;
  actualGasAndOilUSD: number;
  actualInsuranceUSD: number;
  actualRepairsAndMaintenanceUSD: number;
  actualLeasePaymentsUSD: number;
  actualVehicleDepreciationUSD: number;
  parkingAndTollsUSD: number; // Deductible 100% under both methods
}

export interface HomeOfficeComparisonInput {
  homeOfficeSquareFootage: number; // Dedicated exclusive use
  totalHomeSquareFootage: number;
  isRenter: boolean;
  annualRentUSD: number;
  annualMortgageInterestUSD: number;
  annualRealEstateTaxesUSD: number;
  annualHomeownerInsuranceUSD: number;
  annualUtilitiesUSD: number; // Electric, gas, internet, trash
  annualRepairsAndMaintenanceUSD: number;
}

export interface RetirementOptimizationInput {
  netSelfEmploymentProfitUSD: number;
  w2SalaryFromScorpUSD?: number;
  taxpayerAge: number; // e.g. 35 or 52 (catch-up eligible >= 50)
}

export class DeductionOptimizerEngine {
  public static readonly STANDARD_MILEAGE_RATE_2024 = 0.67; // 67 cents/mile
  public static readonly HOME_OFFICE_SIMPLIFIED_RATE = 5.00; // $5 per sq ft
  public static readonly HOME_OFFICE_SIMPLIFIED_MAX_SQFT = 300; // 300 sq ft max ($1,500)
  public static readonly RETIREMENT_ANNUAL_ADDITION_CAP_2024 = 69000;
  public static readonly ELECTIVE_DEFERRAL_401K_2024 = 23000;
  public static readonly CATCHUP_CONTRIBUTION_50PLUS_2024 = 7500;

  /**
   * Compares Standard Mileage Rate vs. Actual Vehicle Expenses
   */
  public static evaluateVehicleDeduction(input: VehicleComparisonInput): {
    standardMileageDeductionUSD: number;
    actualExpenseDeductionUSD: number;
    businessUsePercentage: number;
    recommendedMethod: 'STANDARD_MILEAGE' | 'ACTUAL_EXPENSES';
    dollarDifferenceUSD: number;
    recommendationAudit: string;
  } {
    const totalMiles = input.businessMiles + input.commutingMiles + input.personalMiles;
    const businessRatio = totalMiles > 0 ? input.businessMiles / totalMiles : 0;
    const businessPct = Number((businessRatio * 100).toFixed(1));

    // Method 1: Standard Mileage Rate
    const standardBase = input.businessMiles * DeductionOptimizerEngine.STANDARD_MILEAGE_RATE_2024;
    const standardTotal = Number((standardBase + input.parkingAndTollsUSD).toFixed(2));

    // Method 2: Actual Expenses
    const totalOperatingCosts = 
      input.actualGasAndOilUSD +
      input.actualInsuranceUSD +
      input.actualRepairsAndMaintenanceUSD +
      input.actualLeasePaymentsUSD +
      input.actualVehicleDepreciationUSD;

    const allocatedActual = totalOperatingCosts * businessRatio;
    const actualTotal = Number((allocatedActual + input.parkingAndTollsUSD).toFixed(2));

    const recommendedMethod = standardTotal >= actualTotal ? 'STANDARD_MILEAGE' : 'ACTUAL_EXPENSES';
    const dollarDiff = Number(Math.abs(standardTotal - actualTotal).toFixed(2));

    let audit = '';
    if (recommendedMethod === 'STANDARD_MILEAGE') {
      audit = `Standard mileage yields $${dollarDiff.toLocaleString()} more deduction ($${standardTotal.toLocaleString()} vs $${actualTotal.toLocaleString()}). Requires contemporaneous mileage log.`;
    } else {
      audit = `Actual expenses yield $${dollarDiff.toLocaleString()} more deduction ($${actualTotal.toLocaleString()} vs $${standardTotal.toLocaleString()}). Requires all receipts for gas, repairs, and lease/depreciation.`;
    }

    return {
      standardMileageDeductionUSD: standardTotal,
      actualExpenseDeductionUSD: actualTotal,
      businessUsePercentage: businessPct,
      recommendedMethod,
      dollarDifferenceUSD: dollarDiff,
      recommendationAudit: audit
    };
  }

  /**
   * Compares Simplified Method ($5/sq ft) vs. Actual Home Expenses
   */
  public static evaluateHomeOfficeDeduction(input: HomeOfficeComparisonInput): {
    simplifiedDeductionUSD: number;
    actualExpenseDeductionUSD: number;
    spaceUtilizationPercentage: number;
    recommendedMethod: 'SIMPLIFIED' | 'ACTUAL_EXPENSES';
    dollarDifferenceUSD: number;
    recommendationAudit: string;
  } {
    // 1. Simplified Method: $5 per sq ft up to 300 sq ft
    const qualifyingSqFt = Math.min(DeductionOptimizerEngine.HOME_OFFICE_SIMPLIFIED_MAX_SQFT, input.homeOfficeSquareFootage);
    const simplifiedTotal = Number((qualifyingSqFt * DeductionOptimizerEngine.HOME_OFFICE_SIMPLIFIED_RATE).toFixed(2));

    // 2. Actual Expenses Method
    const spaceRatio = input.totalHomeSquareFootage > 0 
      ? input.homeOfficeSquareFootage / input.totalHomeSquareFootage 
      : 0;
    const spacePct = Number((spaceRatio * 100).toFixed(1));

    const totalHomeCosts = input.isRenter
      ? input.annualRentUSD + input.annualHomeownerInsuranceUSD + input.annualUtilitiesUSD + input.annualRepairsAndMaintenanceUSD
      : input.annualMortgageInterestUSD + input.annualRealEstateTaxesUSD + input.annualHomeownerInsuranceUSD + input.annualUtilitiesUSD + input.annualRepairsAndMaintenanceUSD;

    const actualTotal = Number((totalHomeCosts * spaceRatio).toFixed(2));

    const recommendedMethod = actualTotal >= simplifiedTotal ? 'ACTUAL_EXPENSES' : 'SIMPLIFIED';
    const dollarDiff = Number(Math.abs(actualTotal - simplifiedTotal).toFixed(2));

    let audit = '';
    if (recommendedMethod === 'ACTUAL_EXPENSES') {
      audit = `Actual expenses method saves $${dollarDiff.toLocaleString()} more ($${actualTotal.toLocaleString()} vs $${simplifiedTotal.toLocaleString()}). Uses ${spacePct}% home allocation on Form 8829.`;
    } else {
      audit = `Simplified method saves $${dollarDiff.toLocaleString()} more and requires zero utility/rent receipt tracking ($${simplifiedTotal.toLocaleString()} flat write-off).`;
    }

    return {
      simplifiedDeductionUSD: simplifiedTotal,
      actualExpenseDeductionUSD: actualTotal,
      spaceUtilizationPercentage: spacePct,
      recommendedMethod,
      dollarDifferenceUSD: dollarDiff,
      recommendationAudit: audit
    };
  }

  /**
   * Evaluates maximum tax-deferred retirement contribution options (SEP-IRA vs Solo 401k)
   */
  public static evaluateRetirementContribution(input: RetirementOptimizationInput): {
    maxSepIraContributionUSD: number;
    maxSolo401kContributionUSD: number;
    recommendedPlan: 'SOLO_401K' | 'SEP_IRA';
    incrementalSavingsUSD: number;
    auditDetails: string;
  } {
    const isCatchUp = input.taxpayerAge >= 50;
    const electiveCap = DeductionOptimizerEngine.ELECTIVE_DEFERRAL_401K_2024 + 
      (isCatchUp ? DeductionOptimizerEngine.CATCHUP_CONTRIBUTION_50PLUS_2024 : 0);
    const statutoryCap = DeductionOptimizerEngine.RETIREMENT_ANNUAL_ADDITION_CAP_2024 +
      (isCatchUp ? DeductionOptimizerEngine.CATCHUP_CONTRIBUTION_50PLUS_2024 : 0);

    const compBase = input.w2SalaryFromScorpUSD && input.w2SalaryFromScorpUSD > 0
      ? input.w2SalaryFromScorpUSD
      : Math.max(0, input.netSelfEmploymentProfitUSD * 0.9235); // Adjusted net earnings for sole prop

    // 1. SEP-IRA: Lesser of 25% of comp (or 20% of net profit for Schedule C) or $69k
    const sepRate = input.w2SalaryFromScorpUSD ? 0.25 : 0.20;
    const maxSepIra = Number(Math.min(statutoryCap, compBase * sepRate).toFixed(2));

    // 2. Solo 401(k): Elective Deferral ($23k / $30.5k) + Employer Profit Sharing (25% / 20%) up to statutory cap
    const employeeDeferral = Math.min(compBase, electiveCap);
    const remainingToCap = Math.max(0, statutoryCap - employeeDeferral);
    const employerProfitShare = Math.min(remainingToCap, compBase * sepRate);
    const maxSolo401k = Number(Math.min(statutoryCap, employeeDeferral + employerProfitShare).toFixed(2));

    const recommendedPlan = maxSolo401k >= maxSepIra ? 'SOLO_401K' : 'SEP_IRA';
    const incrementalDiff = Number(Math.abs(maxSolo401k - maxSepIra).toFixed(2));

    return {
      maxSepIraContributionUSD: maxSepIra,
      maxSolo401kContributionUSD: maxSolo401k,
      recommendedPlan,
      incrementalSavingsUSD: incrementalDiff,
      auditDetails: `Solo 401(k) allows sheltering up to $${maxSolo401k.toLocaleString()} ($${incrementalDiff.toLocaleString()} more than SEP-IRA) due to dual employee elective deferral and employer profit sharing.`
    };
  }

  /**
   * Comparison alias for UI components
   */
  public static compareVehicleDeduction(input: VehicleComparisonInput) {
    const res = DeductionOptimizerEngine.evaluateVehicleDeduction(input);
    return {
      ...res,
      actualExpensesDeductionUSD: res.actualExpenseDeductionUSD,
      businessMiles: input.businessMiles
    };
  }

  /**
   * Home office comparison alias for UI components
   */
  public static compareHomeOfficeDeduction(input: HomeOfficeComparisonInput) {
    const res = DeductionOptimizerEngine.evaluateHomeOfficeDeduction(input);
    return {
      ...res,
      simplifiedMethodDeductionUSD: res.simplifiedDeductionUSD,
      actualMethodDeductionUSD: res.actualExpenseDeductionUSD,
      homeOfficeSquareFootage: input.homeOfficeSquareFootage,
      businessPercentage: res.spaceUtilizationPercentage
    };
  }

  /**
   * Retirement optimization alias for UI components
   */
  public static optimizeRetirementContributions(input: RetirementOptimizationInput) {
    const res = DeductionOptimizerEngine.evaluateRetirementContribution(input);
    return {
      ...res,
      sepIraMaxContributionUSD: res.maxSepIraContributionUSD,
      solo401kMaxTotalContributionUSD: res.maxSolo401kContributionUSD,
      recommendedRetirementPlan: res.recommendedPlan,
      advantageOfSolo401kOverSepIraUSD: res.incrementalSavingsUSD
    };
  }
}


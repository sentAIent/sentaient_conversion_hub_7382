/**
 * IRS Form 1040 Schedule C (Profit or Loss From Business) Engine
 * 
 * Implements line-by-line statutory tax preparation for sole proprietors,
 * single-member LLCs, and 1099 independent contractors:
 * - Part I: Gross Receipts, Returns, COGS, and Gross Income.
 * - Part II: Statutory Line 8 through Line 27a expenses including 50% meal disallowance.
 * - Part III: Cost of Goods Sold reconciliation.
 * - Part IV: Vehicle Information (Mileage log deduction).
 * - Part V: Itemized Other Expenses.
 * - Computes Net Profit or (Loss) for Form 1040 Schedule 1 & Schedule SE self-employment tax.
 */

export interface ScheduleCInput {
  taxYear: number;
  proprietorName: string;
  proprietorSSN: string;
  businessName: string;
  businessEIN?: string;
  principalActivityOrProfession: string;
  naicsCode: string; // e.g. "541511" Custom Computer Programming
  accountingMethod: 'CASH' | 'ACCRUAL';

  // Part I: Income
  grossReceiptsOrSales: number; // Line 1
  returnsAndAllowances: number; // Line 2
  otherIncome: number; // Line 6

  // Part III: COGS Inputs
  inventoryAtBeginningOfYear: number; // Line 35
  purchasesLessPersonalCost: number; // Line 36
  costOfLaborDirect: number; // Line 37
  materialsAndSuppliesDirect: number; // Line 38
  otherCostsCOGS: number; // Line 39 (hosting, compute)
  inventoryAtEndOfYear: number; // Line 41

  // Part II: Itemized Expenses
  advertising: number; // Line 8
  carAndTruckExpenses: number; // Line 9 (from Part IV or actual)
  commissionsAndFees: number; // Line 10
  contractLabor1099: number; // Line 11
  depreciationAndSection179: number; // Line 13
  employeeBenefitPrograms: number; // Line 14
  insuranceOtherThanHealth: number; // Line 15
  mortgageInterest: number; // Line 16a
  otherInterest: number; // Line 16b
  legalAndProfessionalServices: number; // Line 17
  officeExpense: number; // Line 18
  pensionAndProfitSharing: number; // Line 19
  rentVehiclesMachinery: number; // Line 20a
  rentOtherBusinessProperty: number; // Line 20b
  repairsAndMaintenance: number; // Line 21
  suppliesNotCOGS?: number; // Line 22
  supplies?: number;
  taxesAndLicenses: number; // Line 23
  travel: number; // Line 24a
  rawBusinessMeals?: number; // Full meals cost before 50% disallowance
  totalMealsRaw?: number;
  utilities: number; // Line 25
  wagesPaid?: number; // Line 26
  wagesLessEmploymentCredits?: number;
  otherExpensesList?: { description: string; amount: number }[]; // Part V Line 48
  otherExpensesLine27a?: { description: string; amount: number }[];

  // Business Use of Home
  homeOfficeSquareFootage?: number; // Up to 300 sq ft for simplified
  homeOfficeActualDeduction?: number; // Form 8829

  // Part IV Vehicle Mileage Log
  vehicleBusinessMiles?: number;
  vehicleMileageBusiness?: number;
  vehicleCommutingMiles?: number;
  vehicleMileageCommuting?: number;
  vehicleOtherPersonalMiles?: number;
  vehicleMileageOtherPersonal?: number;
  standardMileageRateUSD?: number; // Default 0.67 for 2024
}

export interface ScheduleCReport {
  taxYear: number;
  businessName: string;
  naicsCode: string;

  proprietorName?: string;
  proprietorSSN?: string;
  businessEIN?: string;
  partI_GrossReceiptsLine1?: number;
  partI_ReturnsAndAllowancesLine2?: number;
  partI_BalanceLine3?: number;
  partI_CostOfGoodsSoldLine4?: number;
  partI_GrossProfitLine5?: number;
  partI_OtherIncomeLine6?: number;
  partI_GrossIncomeLine7?: number;
  partII_TotalExpensesLine28?: number;
  netProfitOrLossLine31?: number;

  partI_Income: {
    grossReceiptsLine1: number;
    returnsAndAllowancesLine2: number;
    netReceiptsLine3: number;
    costOfGoodsSoldLine4: number;
    grossProfitLine5: number;
    otherIncomeLine6: number;
    grossIncomeLine7: number;
  };

  partII_Expenses: {
    advertisingLine8: number;
    carAndTruckLine9: number;
    carAndTruckExpensesLine9?: number;
    commissionsLine10: number;
    contractLaborLine11: number;
    contractLabor1099Line11?: number;
    depreciationLine13: number;
    depreciationSection179Line13?: number;
    employeeBenefitsLine14: number;
    insuranceLine15: number;
    mortgageInterestLine16a: number;
    otherInterestLine16b: number;
    legalProfessionalLine17: number;
    legalProfessionalServicesLine17?: number;
    officeExpenseLine18: number;
    pensionPlansLine19: number;
    rentMachineryLine20a: number;
    rentBusinessPropertyLine20b: number;
    rentOtherBusinessPropertyLine20b?: number;
    repairsLine21: number;
    suppliesLine22: number;
    taxesLicensesLine23: number;
    travelLine24a: number;
    deductibleMeals50PercentLine24b: number;
    disallowedMealsLine24b: number;
    utilitiesLine25: number;
    wagesLine26: number;
    otherExpensesTotalLine27a: number;
    otherExpensesLine27a?: number;
    totalExpensesBeforeHomeOfficeLine28: number;
    tentativeProfitOrLossLine29: number;
    homeOfficeDeductionLine30: number;
    netProfitOrLossLine31: number;
  };

  partIII_CostOfGoodsSold: {
    beginningInventoryLine35: number;
    purchasesLine36: number;
    costOfLaborLine37: number;
    materialsSuppliesLine38: number;
    otherCostsLine39: number;
    goodsAvailableForSaleLine40: number;
    endingInventoryLine41: number;
    totalCogsLine42: number;
  };

  partV_OtherExpensesDetail: { description: string; amount: number }[];

  selfEmploymentTaxEstimateSE: {
    netEarningsFromSelfEmployment: number; // Net Profit * 92.35%
    socialSecurityTax12_4Percent: number; // Capped at wage base ($168,600 for 2024)
    medicareTax2_9Percent: number; // Uncapped
    totalSelfEmploymentTax: number;
    deductibleHalfFor1040Line15: number;
  };
}

export class ScheduleCEngine {
  public static readonly SOCIAL_SECURITY_WAGE_BASE_2024 = 168600;
  public static readonly STANDARD_MILEAGE_RATE_2024 = 0.67;

  /**
   * Generates a fully calculated IRS Schedule C tax report
   */
  public static generateScheduleC(input: ScheduleCInput): ScheduleCReport {
    // 1. Part III: Cost of Goods Sold Calculation
    const goodsAvailable = input.inventoryAtBeginningOfYear +
      input.purchasesLessPersonalCost +
      input.costOfLaborDirect +
      input.materialsAndSuppliesDirect +
      input.otherCostsCOGS;
    const cogsLine42 = Math.max(0, goodsAvailable - input.inventoryAtEndOfYear);

    // 2. Part I: Gross Income Calculation
    const netReceiptsLine3 = input.grossReceiptsOrSales - input.returnsAndAllowances;
    const grossProfitLine5 = netReceiptsLine3 - cogsLine42;
    const grossIncomeLine7 = grossProfitLine5 + input.otherIncome;

    // 3. Vehicle Car and Truck calculation
    let carAndTruckExpenses = input.carAndTruckExpenses || 0;
    const busMiles = input.vehicleBusinessMiles ?? input.vehicleMileageBusiness ?? 0;
    if (busMiles > 0 && carAndTruckExpenses === 0) {
      const rate = input.standardMileageRateUSD || ScheduleCEngine.STANDARD_MILEAGE_RATE_2024;
      carAndTruckExpenses = Number((busMiles * rate).toFixed(2));
    }

    // 4. Meals 50% statutory disallowance under IRC Section 274(n)
    const rawMeals = input.rawBusinessMeals ?? input.totalMealsRaw ?? 0;
    const deductibleMeals50Percent = Number((rawMeals * 0.50).toFixed(2));
    const disallowedMeals = Number((rawMeals * 0.50).toFixed(2));

    // 5. Part V: Other Expenses
    const otherList = input.otherExpensesList ?? input.otherExpensesLine27a ?? [];
    const otherExpensesTotal = otherList.reduce((sum, item) => sum + item.amount, 0);

    const suppliesCost = input.suppliesNotCOGS ?? input.supplies ?? 0;
    const wagesCost = input.wagesPaid ?? input.wagesLessEmploymentCredits ?? 0;

    // 6. Total Expenses Before Home Office (Line 28)
    const totalExpensesLine28 = 
      input.advertising +
      carAndTruckExpenses +
      input.commissionsAndFees +
      input.contractLabor1099 +
      input.depreciationAndSection179 +
      input.employeeBenefitPrograms +
      input.insuranceOtherThanHealth +
      input.mortgageInterest +
      input.otherInterest +
      input.legalAndProfessionalServices +
      input.officeExpense +
      input.pensionAndProfitSharing +
      input.rentVehiclesMachinery +
      input.rentOtherBusinessProperty +
      input.repairsAndMaintenance +
      suppliesCost +
      input.taxesAndLicenses +
      input.travel +
      deductibleMeals50Percent +
      input.utilities +
      wagesCost +
      otherExpensesTotal;

    const tentativeProfitLine29 = grossIncomeLine7 - totalExpensesLine28;

    // 7. Home Office Deduction (Simplified $5/sq ft up to 300 sq ft = $1,500 max, or Actual)
    let homeOfficeDeduction = 0;
    if (input.homeOfficeActualDeduction) {
      homeOfficeDeduction = input.homeOfficeActualDeduction;
    } else if (input.homeOfficeSquareFootage) {
      const qualifyingSqFt = Math.min(300, input.homeOfficeSquareFootage);
      homeOfficeDeduction = qualifyingSqFt * 5.0; // Simplified rate
    }

    // Home office cannot create a loss under Section 280A
    homeOfficeDeduction = Math.min(homeOfficeDeduction, Math.max(0, tentativeProfitLine29));

    const netProfitOrLossLine31 = Number((tentativeProfitLine29 - homeOfficeDeduction).toFixed(2));

    // 8. Schedule SE Self-Employment Tax Estimation
    let netEarningsSE = 0;
    let ssTax = 0;
    let medicareTax = 0;
    let totalSE = 0;

    if (netProfitOrLossLine31 > 400) {
      netEarningsSE = Number((netProfitOrLossLine31 * 0.9235).toFixed(2));
      const taxableForSS = Math.min(netEarningsSE, ScheduleCEngine.SOCIAL_SECURITY_WAGE_BASE_2024);
      ssTax = Number((taxableForSS * 0.124).toFixed(2)); // 12.4% OASDI
      medicareTax = Number((netEarningsSE * 0.029).toFixed(2)); // 2.9% Medicare
      totalSE = Number((ssTax + medicareTax).toFixed(2));
    }

    const deductibleHalfSE = Number((totalSE * 0.50).toFixed(2));

    return {
      taxYear: input.taxYear,
      businessName: input.businessName,
      naicsCode: input.naicsCode,
      proprietorName: input.proprietorName,
      proprietorSSN: input.proprietorSSN,
      businessEIN: input.businessEIN,
      partI_GrossReceiptsLine1: input.grossReceiptsOrSales,
      partI_ReturnsAndAllowancesLine2: input.returnsAndAllowances,
      partI_BalanceLine3: netReceiptsLine3,
      partI_CostOfGoodsSoldLine4: cogsLine42,
      partI_GrossProfitLine5: grossProfitLine5,
      partI_OtherIncomeLine6: input.otherIncome,
      partI_GrossIncomeLine7: grossIncomeLine7,
      partII_TotalExpensesLine28: totalExpensesLine28,
      netProfitOrLossLine31,
      partI_Income: {
        grossReceiptsLine1: input.grossReceiptsOrSales,
        returnsAndAllowancesLine2: input.returnsAndAllowances,
        netReceiptsLine3,
        costOfGoodsSoldLine4: cogsLine42,
        grossProfitLine5,
        otherIncomeLine6: input.otherIncome,
        grossIncomeLine7
      },
      partII_Expenses: {
        advertisingLine8: input.advertising,
        carAndTruckLine9: carAndTruckExpenses,
        carAndTruckExpensesLine9: carAndTruckExpenses,
        commissionsLine10: input.commissionsAndFees,
        contractLaborLine11: input.contractLabor1099,
        contractLabor1099Line11: input.contractLabor1099,
        depreciationLine13: input.depreciationAndSection179,
        depreciationSection179Line13: input.depreciationAndSection179,
        employeeBenefitsLine14: input.employeeBenefitPrograms,
        insuranceLine15: input.insuranceOtherThanHealth,
        mortgageInterestLine16a: input.mortgageInterest,
        otherInterestLine16b: input.otherInterest,
        legalProfessionalLine17: input.legalAndProfessionalServices,
        legalProfessionalServicesLine17: input.legalAndProfessionalServices,
        officeExpenseLine18: input.officeExpense,
        pensionPlansLine19: input.pensionAndProfitSharing,
        rentMachineryLine20a: input.rentVehiclesMachinery,
        rentBusinessPropertyLine20b: input.rentOtherBusinessProperty,
        rentOtherBusinessPropertyLine20b: input.rentOtherBusinessProperty,
        repairsLine21: input.repairsAndMaintenance,
        suppliesLine22: suppliesCost,
        taxesLicensesLine23: input.taxesAndLicenses,
        travelLine24a: input.travel,
        deductibleMeals50PercentLine24b: deductibleMeals50Percent,
        disallowedMealsLine24b: disallowedMeals,
        utilitiesLine25: input.utilities,
        wagesLine26: wagesCost,
        otherExpensesTotalLine27a: otherExpensesTotal,
        otherExpensesLine27a: otherExpensesTotal,
        totalExpensesBeforeHomeOfficeLine28: totalExpensesLine28,
        tentativeProfitOrLossLine29: tentativeProfitLine29,
        homeOfficeDeductionLine30: homeOfficeDeduction,
        netProfitOrLossLine31
      },
      partIII_CostOfGoodsSold: {
        beginningInventoryLine35: input.inventoryAtBeginningOfYear,
        purchasesLine36: input.purchasesLessPersonalCost,
        costOfLaborLine37: input.costOfLaborDirect,
        materialsSuppliesLine38: input.materialsAndSuppliesDirect,
        otherCostsLine39: input.otherCostsCOGS,
        goodsAvailableForSaleLine40: goodsAvailable,
        endingInventoryLine41: input.inventoryAtEndOfYear,
        totalCogsLine42: cogsLine42
      },
      partV_OtherExpensesDetail: otherList,
      selfEmploymentTaxEstimateSE: {
        netEarningsFromSelfEmployment: netEarningsSE,
        socialSecurityTax12_4Percent: ssTax,
        medicareTax2_9Percent: medicareTax,
        totalSelfEmploymentTax: totalSE,
        deductibleHalfFor1040Line15: deductibleHalfSE
      }
    };
  }
}

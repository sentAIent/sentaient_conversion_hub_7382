/**
 * IRS Form 1120 (U.S. Corporation Income Tax Return) & Schedule M-1 Engine
 * 
 * Implements line-by-line statutory C-Corporation federal tax preparation:
 * - Lines 1 through 11: Total Gross Income.
 * - Lines 12 through 27: Statutory Corporate Deductions.
 * - Lines 28 through 31: Taxable Income, NOL offsets (80% limitation), and 21% Flat Corporate Tax.
 * - Schedule M-1: Mathematical reconciliation of Net Income per Books with Income per Tax Return,
 *   auditing permanent/temporary differences (50% meals, Section 174 R&D, book vs tax depreciation).
 */

export interface Form1120Input {
  taxYear: number;
  corporationName: string;
  employerIdentificationNumber: string; // EIN
  dateIncorporated: string;
  stateOfIncorporation: string;
  totalAssetsUSD: number; // Balance Sheet Line 15(d)

  // Income
  grossReceiptsLine1a: number;
  returnsAndAllowancesLine1b: number;
  costOfGoodsSoldLine2: number;
  dividendsLine4: number;
  interestIncomeLine5: number;
  grossRentsLine6: number;
  capitalGainNetIncomeLine8: number;
  otherIncomeLine10: number;

  // Deductions
  officerCompensationLine12: number;
  salariesAndWagesLine13: number;
  repairsAndMaintenanceLine14: number;
  badDebtsLine15: number;
  rentsLine16: number;
  taxesAndLicensesLine17: number;
  interestExpenseLine18: number;
  charitableContributionsLine19: number;
  taxDepreciationLine20: number; // Tax depreciation from Form 4562
  advertisingLine22: number;
  pensionPlansLine23: number;
  employeeBenefitsLine24: number;
  otherDeductionsLine26: number;

  // Net Operating Loss (NOL) Carryforward
  priorNolCarryforwardUSD: number;

  // Book Income & Book-to-Tax Adjustments for Schedule M-1
  netIncomePerBooks: number;
  federalIncomeTaxRecordedOnBooks: number;
  bookDepreciationAmount: number;
  rawMealsRecordedOnBooks: number; // Total meals before 50% disallowance
  nondeductibleFinesOrPenalties: number;
  taxExemptInterestIncome: number; // Municipal bonds
  section174DomesticRdDifference: number; // Disallowed immediate book expensing vs tax amortization
}

export interface Form1120Report {
  taxYear: number;
  corporationName: string;
  ein: string;

  totalIncomeLine11?: number;
  totalDeductionsLine27?: number;
  taxableIncomeLine30?: number;
  totalTaxLine31?: number;
  scheduleM1Reconciliation?: {
    isReconciled: boolean;
    line1_NetIncomePerBooks: number;
    line2_FederalIncomeTax: number;
    line5c_TravelAndEntertainmentDisallowed: number;
    line5d_Section174RdDifference: number;
    line7_TaxExemptInterest: number;
    line10_IncomePerReturn: number;
    variance: number;
  };

  incomeSection: {
    grossReceiptsLine1a: number;
    returnsLine1b: number;
    netReceiptsLine1c: number;
    cogsLine2: number;
    grossProfitLine3: number;
    interestIncomeLine5: number;
    totalGrossIncomeLine11: number;
  };

  deductionsSection: {
    officerCompensationLine12: number;
    salariesAndWagesLine13: number;
    rentsLine16: number;
    taxesAndLicensesLine17: number;
    interestExpenseLine18: number;
    taxDepreciationLine20: number;
    advertisingLine22: number;
    otherDeductionsLine26: number;
    totalDeductionsLine27: number;
  };

  taxComputation: {
    taxableIncomeBeforeNolLine28: number;
    nolDeductionAllowedLine29a: number; // Capped at 80% of taxable income
    taxableIncomeLine30: number;
    flatCorporateTaxRatePercent: number; // 21%
    totalTaxLine31: number;
  };

  scheduleM1_Reconciliation: {
    line1_NetIncomePerBooks: number;
    line2_FederalIncomeTaxPerBooks: number;
    line3_ExcessCapitalLosses: number;
    line4_IncomeTaxableNotOnBooks: number;
    line5_ExpensesOnBooksNotDeducted: {
      mealsDisallowed50Percent: number;
      section174RdAdjustment: number;
      bookDeprecOverTaxDeprec: number;
      nondeductibleFinesPenalties: number;
      totalLine5: number;
    };
    line6_TotalLines1Through5: number;
    line7_IncomeOnBooksNotTaxable: number;
    line8_DeductionsOnReturnNotOnBooks: {
      taxDeprecOverBookDeprec: number;
      totalLine8: number;
    };
    line9_TotalLines7And8: number;
    line10_ReconciledTaxableIncome: number; // Must strictly equal Line 28
    isM1Balanced: boolean;
    reconciliationVariance: number;
  };
}

export class Form1120Engine {
  public static readonly FLAT_CORPORATE_TAX_RATE = 0.21; // 21% under TCJA

  /**
   * Generates a fully audited Form 1120 return and Schedule M-1 book-to-tax reconciliation
   */
  public static generateForm1120(input: Form1120Input): Form1120Report {
    // 1. Gross Income Lines
    const netReceipts1c = input.grossReceiptsLine1a - input.returnsAndAllowancesLine1b;
    const grossProfit3 = netReceipts1c - input.costOfGoodsSoldLine2;
    const totalGrossIncome11 = 
      grossProfit3 + 
      input.dividendsLine4 + 
      input.interestIncomeLine5 + 
      input.grossRentsLine6 + 
      input.capitalGainNetIncomeLine8 + 
      input.otherIncomeLine10;

    // 2. Deductions Lines
    const totalDeductions27 = 
      input.officerCompensationLine12 +
      input.salariesAndWagesLine13 +
      input.repairsAndMaintenanceLine14 +
      input.badDebtsLine15 +
      input.rentsLine16 +
      input.taxesAndLicensesLine17 +
      input.interestExpenseLine18 +
      input.charitableContributionsLine19 +
      input.taxDepreciationLine20 +
      input.advertisingLine22 +
      input.pensionPlansLine23 +
      input.employeeBenefitsLine24 +
      input.otherDeductionsLine26;

    // 3. Taxable Income & NOL Limitation (IRC Section 172: 80% of taxable income)
    const taxableIncomeBeforeNol28 = Number((totalGrossIncome11 - totalDeductions27).toFixed(2));
    
    let allowedNol = 0;
    if (taxableIncomeBeforeNol28 > 0 && input.priorNolCarryforwardUSD > 0) {
      const maxNol80PercentCap = taxableIncomeBeforeNol28 * 0.80;
      allowedNol = Number(Math.min(input.priorNolCarryforwardUSD, maxNol80PercentCap).toFixed(2));
    }

    const taxableIncome30 = Number(Math.max(0, taxableIncomeBeforeNol28 - allowedNol).toFixed(2));
    const totalTax31 = Number((taxableIncome30 * Form1120Engine.FLAT_CORPORATE_TAX_RATE).toFixed(2));

    // 4. Schedule M-1 Book-to-Tax Reconciliation
    const mealsDisallowed50 = Number((input.rawMealsRecordedOnBooks * 0.50).toFixed(2));

    // Depreciation book vs tax difference
    let bookDeprecOverTax = 0;
    let taxDeprecOverBook = 0;
    if (input.bookDepreciationAmount > input.taxDepreciationLine20) {
      bookDeprecOverTax = Number((input.bookDepreciationAmount - input.taxDepreciationLine20).toFixed(2));
    } else {
      taxDeprecOverBook = Number((input.taxDepreciationLine20 - input.bookDepreciationAmount).toFixed(2));
    }

    const totalLine5ExpensesNotDeducted = Number((
      mealsDisallowed50 + 
      input.section174DomesticRdDifference + 
      bookDeprecOverTax + 
      input.nondeductibleFinesOrPenalties
    ).toFixed(2));

    const line6Total = Number((
      input.netIncomePerBooks +
      input.federalIncomeTaxRecordedOnBooks +
      totalLine5ExpensesNotDeducted
    ).toFixed(2));

    const totalLine8DeductionsNotOnBooks = taxDeprecOverBook;
    const line9Total = Number((input.taxExemptInterestIncome + totalLine8DeductionsNotOnBooks).toFixed(2));

    const reconciledTaxableIncomeM1 = Number((line6Total - line9Total).toFixed(2));
    const variance = Number(Math.abs(reconciledTaxableIncomeM1 - taxableIncomeBeforeNol28).toFixed(2));
    const isM1Balanced = variance < 1.0;

    return {
      taxYear: input.taxYear,
      corporationName: input.corporationName,
      ein: input.employerIdentificationNumber,
      totalIncomeLine11: totalGrossIncome11,
      totalDeductionsLine27: totalDeductions27,
      taxableIncomeLine30: taxableIncome30,
      totalTaxLine31: totalTax31,
      scheduleM1Reconciliation: {
        isReconciled: isM1Balanced,
        line1_NetIncomePerBooks: input.netIncomePerBooks,
        line2_FederalIncomeTax: input.federalIncomeTaxRecordedOnBooks,
        line5c_TravelAndEntertainmentDisallowed: mealsDisallowed50,
        line5d_Section174RdDifference: input.section174DomesticRdDifference,
        line7_TaxExemptInterest: input.taxExemptInterestIncome,
        line10_IncomePerReturn: reconciledTaxableIncomeM1,
        variance
      },
      incomeSection: {
        grossReceiptsLine1a: input.grossReceiptsLine1a,
        returnsLine1b: input.returnsAndAllowancesLine1b,
        netReceiptsLine1c: netReceipts1c,
        cogsLine2: input.costOfGoodsSoldLine2,
        grossProfitLine3: grossProfit3,
        interestIncomeLine5: input.interestIncomeLine5,
        totalGrossIncomeLine11: totalGrossIncome11
      },
      deductionsSection: {
        officerCompensationLine12: input.officerCompensationLine12,
        salariesAndWagesLine13: input.salariesAndWagesLine13,
        rentsLine16: input.rentsLine16,
        taxesAndLicensesLine17: input.taxesAndLicensesLine17,
        interestExpenseLine18: input.interestExpenseLine18,
        taxDepreciationLine20: input.taxDepreciationLine20,
        advertisingLine22: input.advertisingLine22,
        otherDeductionsLine26: input.otherDeductionsLine26,
        totalDeductionsLine27: totalDeductions27
      },
      taxComputation: {
        taxableIncomeBeforeNolLine28: taxableIncomeBeforeNol28,
        nolDeductionAllowedLine29a: allowedNol,
        taxableIncomeLine30: taxableIncome30,
        flatCorporateTaxRatePercent: 21,
        totalTaxLine31: totalTax31
      },
      scheduleM1_Reconciliation: {
        line1_NetIncomePerBooks: input.netIncomePerBooks,
        line2_FederalIncomeTaxPerBooks: input.federalIncomeTaxRecordedOnBooks,
        line3_ExcessCapitalLosses: 0,
        line4_IncomeTaxableNotOnBooks: 0,
        line5_ExpensesOnBooksNotDeducted: {
          mealsDisallowed50Percent: mealsDisallowed50,
          section174RdAdjustment: input.section174DomesticRdDifference,
          bookDeprecOverTaxDeprec: bookDeprecOverTax,
          nondeductibleFinesPenalties: input.nondeductibleFinesOrPenalties,
          totalLine5: totalLine5ExpensesNotDeducted
        },
        line6_TotalLines1Through5: line6Total,
        line7_IncomeOnBooksNotTaxable: input.taxExemptInterestIncome,
        line8_DeductionsOnReturnNotOnBooks: {
          taxDeprecOverBookDeprec: taxDeprecOverBook,
          totalLine8: totalLine8DeductionsNotOnBooks
        },
        line9_TotalLines7And8: line9Total,
        line10_ReconciledTaxableIncome: reconciledTaxableIncomeM1,
        isM1Balanced,
        reconciliationVariance: variance
      }
    };
  }
}

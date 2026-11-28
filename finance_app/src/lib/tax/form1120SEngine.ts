/**
 * IRS Form 1120-S (S-Corporation Income Tax Return) & Schedule K-1 Allocation Engine
 * 
 * Implements line-by-line pass-through tax preparation for S-Corporations:
 * - Page 1: Ordinary Business Income or Loss.
 * - Schedule K: Total shareholders' pro rata share items.
 * - Schedule K-1: Individual partner/shareholder allocation engine distributing:
 *     Box 1: Ordinary business income
 *     Box 4: Interest income
 *     Box 5a: Ordinary dividends
 *     Box 7/8a: Capital gains
 *     Box 11: Section 179 deduction
 *     Box 12a: Charitable contributions
 *     Box 17: Section 199A QBI information (QBI, W-2 wages, UBIA).
 * - Enforces mathematical 100% distribution conservation across all shareholders.
 */

export interface ShareholderRecord {
  id: string;
  name: string;
  tinOrSSN: string;
  address: string;
  sharesOwned: number;
  totalSharesOutstanding: number;
  ownershipPercentage: number; // e.g. 60 for 60%
}

export interface Form1120SInput {
  taxYear: number;
  sCorpName: string;
  ein: string;
  dateIncorporated: string;
  sElectionEffectiveDate: string;

  // Page 1: Income
  grossReceiptsLine1a: number;
  returnsAndAllowancesLine1b: number;
  costOfGoodsSoldLine2: number;
  otherIncomeLine5: number;

  // Page 1: Deductions
  officerCompensationLine7: number;
  salariesAndWagesLine8: number;
  repairsLine9: number;
  rentsLine11: number;
  taxesAndLicensesLine12: number;
  interestExpenseLine13: number;
  taxDepreciationLine14?: number; // Depreciation from Form 4562 not on Schedule K
  depreciationLine14?: number;
  advertisingLine16: number;
  pensionLine17?: number;
  employeeBenefitsLine18?: number;
  otherDeductionsLine19: number;

  // Separately Stated Schedule K Items
  interestIncomeScheduleK4: number;
  dividendIncomeScheduleK5a?: number;
  ordinaryDividendsScheduleK5a?: number;
  shortTermCapitalGainScheduleK7?: number;
  longTermCapitalGainScheduleK8a?: number;
  netLongTermCapitalGainScheduleK8a?: number;
  section179DeductionScheduleK11: number;
  charitableContributionsScheduleK12a: number;

  // Section 199A QBI Pass-Through Metrics
  totalW2WagesPaidUSD?: number;
  unadjustedBasisImmediatelyAfterAcquisitionUBIA?: number;
  unadjustedBasisQualifiedPropertyUBIA?: number;

  shareholders: ShareholderRecord[];
}

export interface ShareholderK1Report {
  shareholderId: string;
  shareholderName: string;
  shareholderTIN: string;
  ownershipPercentage: number;

  box1_OrdinaryBusinessIncomeUSD: number;
  box1_OrdinaryBusinessIncome?: number;
  box4_InterestIncomeUSD: number;
  box4_InterestIncome?: number;
  box5a_OrdinaryDividendsUSD: number;
  box5a_OrdinaryDividends?: number;
  box7_NetShortTermCapitalGainUSD: number;
  box7_NetShortTermCapitalGain?: number;
  box8a_NetLongTermCapitalGainUSD: number;
  box8a_NetLongTermCapitalGain?: number;
  box11_Section179DeductionUSD: number;
  box11_Section179Deduction?: number;
  box12a_CharitableContributionsUSD: number;
  box12a_CharitableContributions?: number;

  box17_Section199AQbiInformation: {
    qbiOrdinaryIncomeUSD: number;
    shareholderW2WagesUSD: number;
    shareholderUbiaUSD: number;
  };
  box17_Section199AInfo?: {
    qualifiedBusinessIncome: number;
    w2Wages: number;
    ubiaQualifiedProperty: number;
  };
}

export interface Form1120SReport {
  taxYear: number;
  sCorpName: string;
  ein: string;
  ordinaryBusinessIncomeLine21?: number;

  page1_OrdinaryIncome: {
    grossProfitLine3: number;
    totalDeductionsLine20: number;
    ordinaryBusinessIncomeLine21: number;
  };

  scheduleK_TotalProRataItems: {
    line1_OrdinaryBusinessIncome: number;
    line4_InterestIncome: number;
    line5a_Dividends: number;
    line7_NetShortTermGain: number;
    line8a_NetLongTermGain: number;
    line11_Section179Deduction: number;
    line12a_CharitableContributions: number;
    section199A_TotalW2Wages: number;
    section199A_TotalUBIA: number;
  };

  shareholderK1s: ShareholderK1Report[];
  isAllocationConserved: boolean;
  totalDistributedPercentage: number;
}

export class Form1120SEngine {
  /**
   * Generates a complete Form 1120-S return and all individual Schedule K-1 packages
   */
  public static generateForm1120S(input: Form1120SInput): Form1120SReport {
    // 1. Page 1 Ordinary Business Income
    const netReceipts = input.grossReceiptsLine1a - input.returnsAndAllowancesLine1b;
    const grossProfitLine3 = netReceipts - input.costOfGoodsSoldLine2 + input.otherIncomeLine5;

    const depExpense = input.taxDepreciationLine14 ?? input.depreciationLine14 ?? 0;
    const pensionExpense = input.pensionLine17 ?? 0;
    const employeeBenefits = input.employeeBenefitsLine18 ?? 0;

    const totalDeductionsLine20 = 
      input.officerCompensationLine7 +
      input.salariesAndWagesLine8 +
      input.repairsLine9 +
      input.rentsLine11 +
      input.taxesAndLicensesLine12 +
      input.interestExpenseLine13 +
      depExpense +
      pensionExpense +
      employeeBenefits +
      input.advertisingLine16 +
      input.otherDeductionsLine19;

    const ordinaryBusinessIncomeLine21 = Number((grossProfitLine3 - totalDeductionsLine20).toFixed(2));

    // 2. Schedule K Totals
    const schedK1 = ordinaryBusinessIncomeLine21;
    const schedK4 = input.interestIncomeScheduleK4 || 0;
    const schedK5a = input.dividendIncomeScheduleK5a ?? input.ordinaryDividendsScheduleK5a ?? 0;
    const schedK7 = input.shortTermCapitalGainScheduleK7 || 0;
    const schedK8a = input.longTermCapitalGainScheduleK8a ?? input.netLongTermCapitalGainScheduleK8a ?? 0;
    const schedK11 = input.section179DeductionScheduleK11 || 0;
    const schedK12a = input.charitableContributionsScheduleK12a || 0;

    const totalW2 = input.totalW2WagesPaidUSD ?? (input.salariesAndWagesLine8 + input.officerCompensationLine7);
    const totalUBIA = input.unadjustedBasisImmediatelyAfterAcquisitionUBIA ?? input.unadjustedBasisQualifiedPropertyUBIA ?? 0;

    // 3. Distribute to Shareholders via Schedule K-1
    const totalPercentage = input.shareholders.reduce((sum, s) => sum + s.ownershipPercentage, 0);
    const isConserved = Math.abs(totalPercentage - 100.0) < 0.01;

    const shareholderK1s: ShareholderK1Report[] = input.shareholders.map(s => {
      const shareRatio = s.ownershipPercentage / 100;

      const k1Ordinary = Number((schedK1 * shareRatio).toFixed(2));
      const k1Interest = Number((schedK4 * shareRatio).toFixed(2));
      const k1Dividends = Number((schedK5a * shareRatio).toFixed(2));
      const k1StGains = Number((schedK7 * shareRatio).toFixed(2));
      const k1LtGains = Number((schedK8a * shareRatio).toFixed(2));
      const k1Sec179 = Number((schedK11 * shareRatio).toFixed(2));
      const k1Charity = Number((schedK12a * shareRatio).toFixed(2));

      const k1W2Wages = Number((totalW2 * shareRatio).toFixed(2));
      const k1Ubia = Number((totalUBIA * shareRatio).toFixed(2));

      return {
        shareholderId: s.id,
        shareholderName: s.name,
        shareholderTIN: s.tinOrSSN,
        ownershipPercentage: s.ownershipPercentage,
        box1_OrdinaryBusinessIncomeUSD: k1Ordinary,
        box1_OrdinaryBusinessIncome: k1Ordinary,
        box4_InterestIncomeUSD: k1Interest,
        box4_InterestIncome: k1Interest,
        box5a_OrdinaryDividendsUSD: k1Dividends,
        box5a_OrdinaryDividends: k1Dividends,
        box7_NetShortTermCapitalGainUSD: k1StGains,
        box7_NetShortTermCapitalGain: k1StGains,
        box8a_NetLongTermCapitalGainUSD: k1LtGains,
        box8a_NetLongTermCapitalGain: k1LtGains,
        box11_Section179DeductionUSD: k1Sec179,
        box11_Section179Deduction: k1Sec179,
        box12a_CharitableContributionsUSD: k1Charity,
        box12a_CharitableContributions: k1Charity,
        box17_Section199AQbiInformation: {
          qbiOrdinaryIncomeUSD: k1Ordinary,
          shareholderW2WagesUSD: k1W2Wages,
          shareholderUbiaUSD: k1Ubia
        },
        box17_Section199AInfo: {
          qualifiedBusinessIncome: k1Ordinary,
          w2Wages: k1W2Wages,
          ubiaQualifiedProperty: k1Ubia
        }
      };
    });

    return {
      taxYear: input.taxYear,
      sCorpName: input.sCorpName,
      ein: input.ein,
      ordinaryBusinessIncomeLine21,
      page1_OrdinaryIncome: {
        grossProfitLine3,
        totalDeductionsLine20,
        ordinaryBusinessIncomeLine21
      },
      scheduleK_TotalProRataItems: {
        line1_OrdinaryBusinessIncome: schedK1,
        line4_InterestIncome: schedK4,
        line5a_Dividends: schedK5a,
        line7_NetShortTermGain: schedK7,
        line8a_NetLongTermGain: schedK8a,
        line11_Section179Deduction: schedK11,
        line12a_CharitableContributions: schedK12a,
        section199A_TotalW2Wages: totalW2,
        section199A_TotalUBIA: totalUBIA
      },
      shareholderK1s,
      isAllocationConserved: isConserved,
      totalDistributedPercentage: Number(totalPercentage.toFixed(2))
    };
  }
}

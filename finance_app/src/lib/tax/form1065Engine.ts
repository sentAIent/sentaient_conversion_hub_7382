/**
 * IRS Form 1065 (U.S. Return of Partnership Income) & Partner K-1 Engine
 * 
 * Implements line-by-line tax preparation for General Partnerships, LLPs, and Multi-Member LLCs:
 * - Page 1: Ordinary Business Income or Loss.
 * - Line 10: Guaranteed Payments to Partners (IRC Section 707(c)).
 * - Schedule K: Distributive share items and self-employment earnings (Line 14a).
 * - Partner Schedule K-1: Capital account analysis (beginning, contributed, income, distributions, ending).
 */

export interface PartnerRecord {
  id: string;
  name: string;
  tinOrSSN: string;
  isGeneralPartner: boolean;
  profitSharePercentage: number;
  lossSharePercentage: number;
  capitalSharePercentage: number;
  beginningCapitalUSD: number;
  capitalContributedDuringYearUSD: number;
  withdrawalsAndDistributionsUSD: number;
  guaranteedPaymentsUSD: number; // Specific fixed payments
}

export interface Form1065Input {
  taxYear: number;
  partnershipName: string;
  ein: string;
  principalBusinessActivity: string;

  // Page 1: Income
  grossReceiptsLine1a: number;
  returnsLine1b: number;
  costOfGoodsSoldLine2: number;
  otherIncomeLine4: number;

  // Page 1: Deductions
  salariesAndWagesLine9: number; // Non-partner wages
  guaranteedPaymentsToPartnersLine10: number; // Line 10
  rentExpenseLine13: number;
  taxesAndLicensesLine14: number;
  interestExpenseLine15: number;
  taxDepreciationLine16a: number;
  otherDeductionsLine20: number;

  // Portfolio items
  interestIncomeScheduleK5: number;
  dividendIncomeScheduleK6a?: number;
  netLongTermCapitalGainScheduleK9a?: number;
  charitableContributionsScheduleK13a?: number;
  section179DeductionScheduleK12?: number;

  partners: PartnerRecord[];
}

export interface PartnerK1Report {
  partnerId: string;
  partnerName: string;
  isGeneralPartner: boolean;
  profitSharePercentage: number;

  box1_OrdinaryBusinessIncomeUSD: number;
  box1_OrdinaryBusinessIncome?: number;
  box4_GuaranteedPaymentsServicesUSD: number;
  box4c_TotalGuaranteedPayments?: number;
  box5_InterestIncomeUSD: number;
  box6a_OrdinaryDividendsUSD: number;
  box12_Section179Deduction?: number;
  box14a_NetEarningsFromSelfEmploymentUSD: number;
  box14a_NetEarningsFromSelfEmployment?: number;

  capitalAccountAnalysis_ItemL: {
    beginningCapital: number;
    capitalContributed: number;
    currentYearNetIncomeAllocated: number;
    withdrawalsAndDistributions: number;
    endingCapitalAccount: number;
  };
  itemL_CapitalAccount?: {
    beginningCapitalAccount: number;
    capitalContributedDuringYear: number;
    currentYearNetIncome: number;
    withdrawalsAndDistributions: number;
    endingCapitalAccount: number;
  };
}

export interface Form1065Report {
  taxYear: number;
  partnershipName: string;
  ein: string;
  ordinaryBusinessIncomeLine22?: number;

  page1_OrdinaryIncome: {
    grossProfitLine3: number;
    guaranteedPaymentsLine10: number;
    totalDeductionsLine21: number;
    ordinaryBusinessIncomeLine22: number;
  };

  scheduleK_Totals: {
    line1_OrdinaryBusinessIncome: number;
    line4_GuaranteedPayments: number;
    line5_InterestIncome: number;
    line14a_TotalSelfEmploymentEarnings: number;
    line14a_NetSelfEmploymentEarnings?: number;
  };

  partnerK1s: PartnerK1Report[];
  isProfitDistributionConserved: boolean;
}

export class Form1065Engine {
  /**
   * Generates Form 1065 partnership tax return and partner Schedule K-1s
   */
  public static generateForm1065(input: Form1065Input): Form1065Report {
    // 1. Page 1 Ordinary Business Income
    const netReceipts = input.grossReceiptsLine1a - input.returnsLine1b;
    const grossProfitLine3 = netReceipts - input.costOfGoodsSoldLine2 + input.otherIncomeLine4;

    const totalDeductionsLine21 = 
      input.salariesAndWagesLine9 +
      input.guaranteedPaymentsToPartnersLine10 +
      input.rentExpenseLine13 +
      input.taxesAndLicensesLine14 +
      input.interestExpenseLine15 +
      input.taxDepreciationLine16a +
      input.otherDeductionsLine20;

    const ordinaryBusinessIncomeLine22 = Number((grossProfitLine3 - totalDeductionsLine21).toFixed(2));

    // 2. Schedule K Totals
    const schedK1 = ordinaryBusinessIncomeLine22;
    const schedK4 = input.guaranteedPaymentsToPartnersLine10;
    const schedK5 = input.interestIncomeScheduleK5 || 0;

    // Self-employment calculation across all partners
    let totalSE = 0;

    const totalProfitPct = input.partners.reduce((sum, p) => sum + p.profitSharePercentage, 0);
    const isConserved = Math.abs(totalProfitPct - 100.0) < 0.01;

    const partnerK1s: PartnerK1Report[] = input.partners.map(p => {
      const shareRatio = p.profitSharePercentage / 100;
      const k1Ordinary = Number((schedK1 * shareRatio).toFixed(2));
      const k1Guaranteed = p.guaranteedPaymentsUSD || 0;
      const k1Interest = Number((schedK5 * shareRatio).toFixed(2));
      const k1Dividends = Number(((input.dividendIncomeScheduleK6a || 0) * shareRatio).toFixed(2));

      // General partners pay SE tax on ordinary income + guaranteed payments.
      // Limited partners pay SE tax ONLY on guaranteed payments for services.
      const seEarnings = p.isGeneralPartner 
        ? Number((k1Ordinary + k1Guaranteed).toFixed(2))
        : Number(k1Guaranteed.toFixed(2));

      totalSE += seEarnings;

      // Item L: Partner's Capital Account Analysis
      const netIncomeAllocated = k1Ordinary + k1Interest + k1Dividends;
      const endingCapital = Number((
        p.beginningCapitalUSD + 
        p.capitalContributedDuringYearUSD + 
        netIncomeAllocated - 
        p.withdrawalsAndDistributionsUSD
      ).toFixed(2));

      const sec179Deduction = input.section179DeductionScheduleK12 || 0;
      const k1Sec179 = Number((sec179Deduction * (p.profitSharePercentage / 100)).toFixed(2));

      return {
        partnerId: p.id,
        partnerName: p.name,
        isGeneralPartner: p.isGeneralPartner,
        profitSharePercentage: p.profitSharePercentage,
        box1_OrdinaryBusinessIncomeUSD: k1Ordinary,
        box1_OrdinaryBusinessIncome: k1Ordinary,
        box4_GuaranteedPaymentsServicesUSD: k1Guaranteed,
        box4c_TotalGuaranteedPayments: k1Guaranteed,
        box5_InterestIncomeUSD: k1Interest,
        box6a_OrdinaryDividendsUSD: k1Dividends,
        box12_Section179Deduction: k1Sec179,
        box14a_NetEarningsFromSelfEmploymentUSD: seEarnings,
        box14a_NetEarningsFromSelfEmployment: seEarnings,
        capitalAccountAnalysis_ItemL: {
          beginningCapital: p.beginningCapitalUSD,
          capitalContributed: p.capitalContributedDuringYearUSD,
          currentYearNetIncomeAllocated: netIncomeAllocated,
          withdrawalsAndDistributions: p.withdrawalsAndDistributionsUSD,
          endingCapitalAccount: endingCapital
        },
        itemL_CapitalAccount: {
          beginningCapitalAccount: p.beginningCapitalUSD,
          capitalContributedDuringYear: p.capitalContributedDuringYearUSD,
          currentYearNetIncome: netIncomeAllocated,
          withdrawalsAndDistributions: p.withdrawalsAndDistributionsUSD,
          endingCapitalAccount: endingCapital
        }
      };
    });

    return {
      taxYear: input.taxYear,
      partnershipName: input.partnershipName,
      ein: input.ein,
      ordinaryBusinessIncomeLine22,
      page1_OrdinaryIncome: {
        grossProfitLine3,
        guaranteedPaymentsLine10: schedK4,
        totalDeductionsLine21,
        ordinaryBusinessIncomeLine22
      },
      scheduleK_Totals: {
        line1_OrdinaryBusinessIncome: schedK1,
        line4_GuaranteedPayments: schedK4,
        line5_InterestIncome: schedK5,
        line14a_TotalSelfEmploymentEarnings: Number(totalSE.toFixed(2)),
        line14a_NetSelfEmploymentEarnings: Number(totalSE.toFixed(2))
      },
      partnerK1s,
      isProfitDistributionConserved: isConserved
    };
  }
}

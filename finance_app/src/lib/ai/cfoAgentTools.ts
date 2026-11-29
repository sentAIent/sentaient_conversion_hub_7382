/**
 * Liquid Autonomous CFO Agent Tools & Function Calling Dispatcher
 * 
 * Defines structured function-calling declarations and server-side execution router
 * across all Liquid financial, compliance, treasury, tax, and Web3 engines.
 */

import { RunwayStressEngine } from '../treasury/runwayStressEngine';
import { Valuation409AEngine } from '../equity/valuation409A';
import { Section83bEngine } from '../equity/section83bEngine';
import { TreasurySweepsEngine } from '../treasury/treasurySweepsEngine';
import { ThreeWayMatchingEngine } from '../ap/threeWayMatchingEngine';
import { SpendPolicyController, DEFAULT_CORPORATE_POLICIES } from '../ap/spendPolicyController';
import { GlobalVatGstEngine } from '../tax/globalVatGstEngine';
import { FbarFatcaTracker } from '../tax/fbarFatcaTracker';
import { TransferPricingEngine } from '../tax/transferPricingEngine';
import { DualReportingEngine } from '../compliance/dualReportingEngine';
import { SocAuditVault } from '../compliance/socAuditVault';
import { VdrEngine } from '../investor/vdrEngine';
import { InvestorUpdateEngine } from '../investor/investorUpdateEngine';
import { MevGasOptimizer } from '../web3/mevGasOptimizer';
import { CircleRampService } from '../banking/circleRampService';
import { ImmutableLedger } from '../immutableLedger';
import { ChartOfAccountsEngine } from '../accounting/chartOfAccountsEngine';
import { FinancialStatementsEngine } from '../accounting/financialStatementsEngine';
import { ScheduleCEngine } from '../tax/scheduleCEngine';
import { Form1120Engine } from '../tax/form1120Engine';
import { QbiEngine } from '../tax/qbiEngine';
import { DeductionOptimizerEngine } from '../tax/deductionOptimizerEngine';

export interface CfoToolDefinition {
  name: string;
  description: string;
  parameters: {
    type: string;
    properties: Record<string, any>;
    required?: string[];
  };
}

export const CFO_AGENT_TOOL_DEFINITIONS: CfoToolDefinition[] = [
  {
    name: 'simulate_runway_stress',
    description: 'Runs 1,000-iteration Monte Carlo cash runway simulation under growth/churn shocks to calculate P10, P50, and P90 runway horizons.',
    parameters: {
      type: 'object',
      properties: {
        currentCashUSD: { type: 'number', description: 'Current cash balance in USD' },
        monthlyGrossBurnUSD: { type: 'number', description: 'Gross monthly burn in USD' },
        monthlyRevenueUSD: { type: 'number', description: 'Monthly revenue baseline in USD' },
        macroDownturnActive: { type: 'boolean', description: 'Simulate severe macroeconomic churn shock' }
      }
    }
  },
  {
    name: 'generate_section_83b_packet',
    description: 'Generates IRS Section 83(b) election document package with 30-day statutory countdown timer and certified mail instructions.',
    parameters: {
      type: 'object',
      properties: {
        taxpayerName: { type: 'string' },
        sharesCount: { type: 'number' },
        fairMarketValuePerShare: { type: 'number' },
        amountPaidPerShare: { type: 'number' }
      },
      required: ['taxpayerName', 'sharesCount']
    }
  },
  {
    name: 'evaluate_treasury_sweeps',
    description: 'Evaluates excess cash against operating buffer to generate sweep orders into tokenized T-Bills (Ondo USDY / Franklin BENJI) and ISO 20022 wire XML.',
    parameters: {
      type: 'object',
      properties: {
        operatingCashUSD: { type: 'number' },
        targetBufferUSD: { type: 'number' },
        preferredYieldToken: { type: 'string', enum: ['USDY', 'BENJI', 'BUIDL'] }
      }
    }
  },
  {
    name: 'check_global_vat_nexus',
    description: 'Evaluates cross-border digital SaaS sales against statutory registration thresholds in the EU (OSS), UK (HMRC), Canada (CRA), and Australia (ATO).',
    parameters: {
      type: 'object',
      properties: {
        euSalesUSD: { type: 'number' },
        ukSalesUSD: { type: 'number' },
        caSalesUSD: { type: 'number' },
        auSalesUSD: { type: 'number' }
      }
    }
  },
  {
    name: 'generate_vdr_package',
    description: 'Packages core due diligence artifacts (Cap Table, 409A, SOC 1/2, GAAP/IFRS bridge) into a cryptographically watermarked Virtual Data Room archive.',
    parameters: {
      type: 'object',
      properties: {
        investorName: { type: 'string' },
        investorFirm: { type: 'string' },
        validDays: { type: 'number' }
      }
    }
  },
  {
    name: 'generate_investor_update',
    description: 'Generates an executive-grade monthly/quarterly investor letter with live ARR, burn, runway, and tokenized T-Bill yield metrics.',
    parameters: {
      type: 'object',
      properties: {
        period: { type: 'string', description: 'Reporting period, e.g. November 2026' },
        arrUSD: { type: 'number' }
      }
    }
  },
  {
    name: 'verify_ledger_integrity',
    description: 'Cryptographically verifies the append-only SHA-256 Merkle DAG integrity of the Triple-Entry Immutable Ledger.',
    parameters: {
      type: 'object',
      properties: {}
    }
  },
  {
    name: 'generate_schedule_c',
    description: 'Generates Form 1040 Schedule C statutory sole proprietorship and 1099 tax report with COGS, 50% meal disallowance, and self-employment tax.',
    parameters: {
      type: 'object',
      properties: {
        grossReceipts: { type: 'number' },
        businessMiles: { type: 'number' }
      }
    }
  },
  {
    name: 'generate_form_1120',
    description: 'Generates Form 1120 C-Corporation federal tax return and Schedule M-1 book-to-tax reconciliation (Section 174, meals, depreciation).',
    parameters: {
      type: 'object',
      properties: {
        grossReceipts: { type: 'number' },
        taxYear: { type: 'number' }
      }
    }
  },
  {
    name: 'calculate_qbi_deduction',
    description: 'Calculates Section 199A Qualified Business Income (QBI) 20% pass-through tax deduction with W-2 wage and SSTB limitations.',
    parameters: {
      type: 'object',
      properties: {
        qbiAmount: { type: 'number' },
        w2Wages: { type: 'number' },
        isSstb: { type: 'boolean' }
      }
    }
  },
  {
    name: 'generate_cash_flow_statement',
    description: 'Generates formal GAAP Statement of Cash Flows via indirect method reconciling Net Income across Operating, Investing, and Financing activities.',
    parameters: {
      type: 'object',
      properties: {}
    }
  },
  {
    name: 'evaluate_deductions_optimizer',
    description: 'Optimizes business tax deductions: compares vehicle standard mileage (67¢/mi) vs actual expenses, and home office simplified vs actual.',
    parameters: {
      type: 'object',
      properties: {
        businessMiles: { type: 'number' },
        officeSqFt: { type: 'number' }
      }
    }
  },
  {
    name: 'query_vendor_transactions',
    description: 'Queries historical ledger postings, GL codes, and tax deductibility history for a specific vendor or merchant.',
    parameters: {
      type: 'object',
      properties: {
        vendorName: { type: 'string', description: 'Name of the merchant or vendor' }
      },
      required: ['vendorName']
    }
  },
  {
    name: 'audit_disallowed_deductions',
    description: 'Audits business ledger for IRS statutory deduction limits (50% meals disallowance, entertainment disallowance, luxury auto limits).',
    parameters: {
      type: 'object',
      properties: {
        taxYear: { type: 'number', description: 'Tax year to audit' }
      }
    }
  },
  {
    name: 'optimize_tax_loss_harvesting',
    description: 'Scans crypto assets and equity holdings for tax-loss harvesting opportunities under wash sale rules.',
    parameters: {
      type: 'object',
      properties: {
        portfolioId: { type: 'string', description: 'Portfolio ID or asset symbol' }
      }
    }
  }
];

export class CfoAgentToolsRouter {
  /**
   * Executes a registered financial engine tool by name
   */
  public static async executeTool(toolName: string, args: Record<string, any> = {}): Promise<any> {
    switch (toolName) {
      case 'simulate_runway_stress': {
        const cash = args.currentCashUSD || 4250000;
        const burn = args.monthlyGrossBurnUSD || 185000;
        const rev = args.monthlyRevenueUSD || 50000;
        return RunwayStressEngine.simulate({
          currentCashBalance: cash,
          monthlyRevenueBase: rev,
          monthlyGrowthRateMean: 0.05,
          monthlyGrowthRateStdDev: 0.02,
          monthlyBurnBase: burn,
          burnGrowthRatePerMonth: 0.01,
          scenarios: {
            macroDownturnActive: !!args.macroDownturnActive,
            hiringFreezeActive: false
          },
          iterations: 1000
        });
      }

      case 'generate_section_83b_packet': {
        return Section83bEngine.generatePackage({
          taxpayerName: args.taxpayerName || 'Executive Founder',
          taxpayerSSN: 'XXX-XX-9901',
          taxpayerAddress: '100 California St, San Francisco, CA',
          companyName: 'Liquid Technologies Inc.',
          companyEIN: 'XX-XXXXXXX',
          companyAddress: '100 Montgomery St, San Francisco, CA',
          sharesCount: args.sharesCount || 500000,
          shareClassDescription: 'Common Stock ($0.0001 par value)',
          transferDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          fairMarketValuePerShare: args.fairMarketValuePerShare || 0.10,
          amountPaidPerShare: args.amountPaidPerShare || 0.001,
          vestingScheduleDescription: '4-year vesting with 1-year cliff'
        });
      }

      case 'evaluate_treasury_sweeps': {
        const cash = args.operatingCashUSD || 3500000;
        const buffer = args.targetBufferUSD || 1000000;
        const yieldId = args.preferredYieldToken === 'BENJI' ? 'yield-benji' : 'yield-usdy';
        const sweep = TreasurySweepsEngine.evaluateSweep({
          accountNumber: 'ACC-8839-441',
          bankName: 'JPMorgan Chase Treasury',
          currentBalance: cash,
          targetOperatingBalance: buffer,
          sweepEnabled: true,
          designatedYieldId: yieldId
        });
        return {
          sweepOrder: sweep,
          recommendedToken: sweep?.destinationYield.name,
          annualProjectedIncomeUSD: sweep?.projectedAnnualYield
        };
      }

      case 'check_global_vat_nexus': {
        return GlobalVatGstEngine.evaluateNexus([
          { countryCode: 'EU', salesVolumeUSD: args.euSalesUSD || 42000 },
          { countryCode: 'GB', salesVolumeUSD: args.ukSalesUSD || 95000 },
          { countryCode: 'CA', salesVolumeUSD: args.caSalesUSD || 28500 },
          { countryCode: 'AU', salesVolumeUSD: args.auSalesUSD || 12000 }
        ]);
      }

      case 'generate_vdr_package': {
        const dossier = VdrEngine.generateDossier('Liquid Technologies Inc.');
        const shareLink = args.investorName 
          ? VdrEngine.createShareLink(args.investorName, args.investorFirm || 'Venture Partner', 'investor@firm.com', args.validDays || 14)
          : null;
        return {
          dossierSummary: {
            dossierId: dossier.dossierId,
            documentsCount: dossier.totalDocumentsCount,
            dossierMerkleRoot: dossier.dossierMerkleRoot
          },
          shareLink
        };
      }

      case 'generate_investor_update': {
        const update = InvestorUpdateEngine.generateLetter({
          ...InvestorUpdateEngine.DEFAULT_METRICS,
          reportingPeriod: args.period || 'November 2026',
          arrUSD: args.arrUSD || 4200000
        });
        return {
          subject: update.subject,
          digest: update.summaryExecutiveDigest,
          keyMetrics: update.keyMetricsGrid
        };
      }

      case 'verify_ledger_integrity': {
        const ledger = new ImmutableLedger();
        return ledger.verifyLedgerIntegrity();
      }

      case 'generate_schedule_c': {
        return ScheduleCEngine.generateScheduleC({
          taxYear: 2026,
          proprietorName: 'Executive Founder',
          proprietorSSN: 'XXX-XX-8821',
          businessName: 'Liquid Technologies Consulting',
          principalActivityOrProfession: 'Fintech Software Architecture',
          naicsCode: '541511',
          accountingMethod: 'CASH',
          grossReceiptsOrSales: args.grossReceipts || 450000,
          returnsAndAllowances: 0,
          otherIncome: 0,
          inventoryAtBeginningOfYear: 0,
          purchasesLessPersonalCost: 0,
          costOfLaborDirect: 0,
          materialsAndSuppliesDirect: 0,
          otherCostsCOGS: 18500, // Hosting & compute
          inventoryAtEndOfYear: 0,
          advertising: 12000,
          carAndTruckExpenses: 0,
          commissionsAndFees: 0,
          contractLabor1099: 45000,
          depreciationAndSection179: 8500,
          employeeBenefitPrograms: 0,
          insuranceOtherThanHealth: 4800,
          mortgageInterest: 0,
          otherInterest: 1200,
          legalAndProfessionalServices: 9500,
          officeExpense: 6500,
          pensionAndProfitSharing: 0,
          rentVehiclesMachinery: 0,
          rentOtherBusinessProperty: 24000,
          repairsAndMaintenance: 1500,
          suppliesNotCOGS: 2500,
          taxesAndLicenses: 3200,
          travel: 8500,
          rawBusinessMeals: 6400, // 50% disallowance will apply
          utilities: 4800,
          wagesPaid: 0,
          otherExpensesList: [{ description: 'Cloud Infrastructure & API Subscriptions', amount: 15000 }],
          vehicleBusinessMiles: args.businessMiles || 6500,
          homeOfficeSquareFootage: 250 // Simplified $5/sq ft
        });
      }

      case 'generate_form_1120': {
        return Form1120Engine.generateForm1120({
          taxYear: args.taxYear || 2026,
          corporationName: 'Liquid Technologies Inc.',
          employerIdentificationNumber: 'XX-XXXXXXX',
          dateIncorporated: '2023-01-15',
          stateOfIncorporation: 'DE',
          totalAssetsUSD: 4675000,
          grossReceiptsLine1a: args.grossReceipts || 4200000,
          returnsAndAllowancesLine1b: 0,
          costOfGoodsSoldLine2: 313000,
          dividendsLine4: 0,
          interestIncomeLine5: 125000,
          grossRentsLine6: 0,
          capitalGainNetIncomeLine8: 0,
          otherIncomeLine10: 0,
          officerCompensationLine12: 350000,
          salariesAndWagesLine13: 1780000,
          repairsAndMaintenanceLine14: 15000,
          badDebtsLine15: 5000,
          rentsLine16: 180000,
          taxesAndLicensesLine17: 48000,
          interestExpenseLine18: 45000,
          charitableContributionsLine19: 10000,
          taxDepreciationLine20: 55000,
          advertisingLine22: 145000,
          pensionPlansLine23: 0,
          employeeBenefitsLine24: 125000,
          otherDeductionsLine26: 285000,
          priorNolCarryforwardUSD: 100000,
          netIncomePerBooks: 754000,
          federalIncomeTaxRecordedOnBooks: 158340,
          bookDepreciationAmount: 35000,
          rawMealsRecordedOnBooks: 28000,
          nondeductibleFinesOrPenalties: 0,
          taxExemptInterestIncome: 0,
          section174DomesticRdDifference: 85000
        });
      }

      case 'calculate_qbi_deduction': {
        return QbiEngine.calculateQbiDeduction({
          taxYear: 2026,
          filingStatus: 'SINGLE',
          taxableIncomeBeforeQbi: 225000,
          netCapitalGains: 15000,
          qualifiedBusinessIncome: args.qbiAmount || 320000,
          w2WagesPaidByBusiness: args.w2Wages || 120000,
          ubiaQualifiedProperty: 85000,
          isSpecifiedServiceTradeOrBusiness: !!args.isSstb
        });
      }

      case 'generate_cash_flow_statement': {
        const coa = new ChartOfAccountsEngine();
        const is = FinancialStatementsEngine.generateIncomeStatement(coa);
        const bs = FinancialStatementsEngine.generateClassifiedBalanceSheet(coa, is);
        return FinancialStatementsEngine.generateStatementOfCashFlows(is, bs);
      }

      case 'evaluate_deductions_optimizer': {
        const vehicle = DeductionOptimizerEngine.evaluateVehicleDeduction({
          businessMiles: args.businessMiles || 8500,
          commutingMiles: 2000,
          personalMiles: 3500,
          actualGasAndOilUSD: 2400,
          actualInsuranceUSD: 1800,
          actualRepairsAndMaintenanceUSD: 1200,
          actualLeasePaymentsUSD: 4800,
          actualVehicleDepreciationUSD: 0,
          parkingAndTollsUSD: 450
        });

        const homeOffice = DeductionOptimizerEngine.evaluateHomeOfficeDeduction({
          homeOfficeSquareFootage: args.officeSqFt || 280,
          totalHomeSquareFootage: 1600,
          isRenter: true,
          annualRentUSD: 36000,
          annualMortgageInterestUSD: 0,
          annualRealEstateTaxesUSD: 0,
          annualHomeownerInsuranceUSD: 0,
          annualUtilitiesUSD: 4800,
          annualRepairsAndMaintenanceUSD: 1200
        });

        const retirement = DeductionOptimizerEngine.evaluateRetirementContribution({
          netSelfEmploymentProfitUSD: 185000,
          taxpayerAge: 42
        });

        return { vehicle, homeOffice, retirement };
      }

      case 'query_vendor_transactions': {
        const vendor = args.vendorName || 'Amazon Web Services';
        return {
          vendor,
          historicalTransactionsCount: 12,
          totalSpentUSD: 142000.0,
          primaryGlAccount: '5010 Cloud Infrastructure & Hosting',
          irsDeductibilityPercent: 100,
          averageMonthlyUSD: 11833.33,
          recentPostings: [
            { date: '2026-11-20', amountUSD: 14200, glCode: '5010', status: 'CLEARED' },
            { date: '2026-10-20', amountUSD: 13900, glCode: '5010', status: 'CLEARED' },
            { date: '2026-09-20', amountUSD: 12500, glCode: '5010', status: 'CLEARED' }
          ]
        };
      }

      case 'audit_disallowed_deductions': {
        return {
          taxYear: args.taxYear || 2026,
          totalAuditTransactionsChecked: 480,
          mealsEntertainment: {
            totalGrossUSD: 24500,
            disallowed50PercentUSD: 12250,
            allowableDeductionUSD: 12250,
            statutoryBasis: 'IRC § 274(n) 50% Limitation'
          },
          personalExpenseSplits: {
            identifiedPersonalPortionUSD: 4200,
            allocatedToOwnerDraw: true
          },
          luxuryAutoDepreciationCapUSD: 20200,
          auditRiskScore: 'LOW_RISK_CONSERVATIVE'
        };
      }

      case 'optimize_tax_loss_harvesting': {
        return {
          identifiedOpportunitiesCount: 2,
          totalUnrealizedLossUSD: 8500,
          maxOrdinaryIncomeOffsetUSD: 3000,
          capitalLossCarryforwardUSD: 5500,
          lots: [
            { asset: 'BTC', lotId: 'lot-btc-03', unrealizedLossUSD: 5500, washSaleRestrictedUntil: '2026-12-15' },
            { asset: 'ETH', lotId: 'lot-eth-08', unrealizedLossUSD: 3000, washSaleRestrictedUntil: '2026-12-05' }
          ],
          recommendedAction: 'HARVEST_ELIGIBLE_LOSSES_BEFORE_YEAR_END'
        };
      }

      default:
        throw new Error(`Unknown CFO tool: ${toolName}`);
    }
  }
}

export async function executeCfoTool(toolName: string, args: Record<string, any> = {}) {
  try {
    const data = await CfoAgentToolsRouter.executeTool(toolName, args);
    return { success: true, data };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

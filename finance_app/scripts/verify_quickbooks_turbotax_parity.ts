/**
 * Verification Test Suite: QuickBooks & TurboTax Full Parity System
 * 
 * Verifies all 11 core accounting and tax preparation engines + AI CFO Co-Pilot tools.
 */

import { ChartOfAccountsEngine, ChartAccount } from '../src/lib/accounting/chartOfAccountsEngine';
import { BankRulesEngine, RawBankTransaction } from '../src/lib/accounting/bankRulesEngine';
import { FinancialStatementsEngine } from '../src/lib/accounting/financialStatementsEngine';
import { FixedAssetEngine, FixedAsset } from '../src/lib/accounting/fixedAssetEngine';
import { ScheduleCEngine, ScheduleCInput } from '../src/lib/tax/scheduleCEngine';
import { Form1120Engine, Form1120Input } from '../src/lib/tax/form1120Engine';
import { Form1120SEngine, Form1120SInput } from '../src/lib/tax/form1120SEngine';
import { Form1065Engine, Form1065Input } from '../src/lib/tax/form1065Engine';
import { Form4562Engine, Form4562Input } from '../src/lib/tax/form4562Engine';
import { QbiEngine, QbiEvaluationInput } from '../src/lib/tax/qbiEngine';
import { 
  DeductionOptimizerEngine, 
  VehicleComparisonInput, 
  HomeOfficeComparisonInput, 
  RetirementOptimizationInput 
} from '../src/lib/tax/deductionOptimizerEngine';
import { CFO_AGENT_TOOL_DEFINITIONS, CfoAgentToolsRouter } from '../src/lib/ai/cfoAgentTools';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`  ✓ ${message}`);
}

async function runParityVerification() {
  console.log('\n================================================================');
  console.log('🚀 RUNNING QUICKBOOKS & TURBOTAX COMPREHENSIVE PARITY VERIFICATION');
  console.log('================================================================\n');

  // -------------------------------------------------------------
  // TEST 1: Chart of Accounts Engine (GAAP Hierarchy & Equation)
  // -------------------------------------------------------------
  console.log('--- TEST 1: Chart of Accounts Engine ---');
  const coa = new ChartOfAccountsEngine();
  const allAccounts = coa.getAllAccounts();
  assert(allAccounts.length >= 20, `Loaded ${allAccounts.length} standard GAAP accounts (expected >= 20)`);

  const checking = coa.getAccount('1010');
  assert(checking !== undefined && checking.classification === 'ASSET', 'Account 1010 Operating Checking is ASSET');
  assert(checking?.normalBalance === 'DEBIT', 'Account 1010 normal balance is DEBIT');

  const ap = coa.getAccount('2010');
  assert(ap !== undefined && ap.normalBalance === 'CREDIT', 'Account 2010 AP normal balance is CREDIT');

  // Test dynamic account creation
  coa.addAccount({
    accountNumber: '6450',
    name: 'AI Model Inference Costs',
    classification: 'EXPENSE',
    subtype: 'SOFTWARE_HOSTING',
    normalBalance: 'DEBIT',
    description: 'Anthropic & OpenAI API usage',
    currentBalanceUSD: 15000,
    isActive: true,
    isTaxDeductible: true,
    taxScheduleLineMapping: 'Schedule C Line 27a / Form 1120 Line 26'
  });
  const newAcc = coa.getAccount('6450');
  assert(newAcc !== undefined && newAcc.name === 'AI Model Inference Costs', 'Custom account 6450 added successfully');

  // Verify equation
  const totals = coa.calculateClassificationTotals();
  assert(totals['ASSET'] > 0, `Assets total is positive: $${totals['ASSET'].toLocaleString()}`);
  assert(totals['REVENUE'] > 0, `Revenue total is positive: $${totals['REVENUE'].toLocaleString()}`);

  // -------------------------------------------------------------
  // TEST 2: Bank Rules & Auto-Categorization Engine
  // -------------------------------------------------------------
  console.log('\n--- TEST 2: Bank Rules Engine & Multi-Way Splits ---');
  const rules = new BankRulesEngine();
  
  // Test AWS matching rule
  const awsTx: RawBankTransaction = {
    id: 'tx-aws-1',
    date: '2026-06-01',
    merchant: 'Amazon Web Services',
    description: 'AWS.AMAZON.COM COMPUTE INSTANCES',
    amountUSD: -4820,
    bankAccount: '1010'
  };
  const awsMatch = rules.evaluateTransaction(awsTx);
  assert(awsMatch !== null, 'AWS transaction matched a rule');
  assert(awsMatch?.primaryAccountNumber === '5010', 'AWS transaction classified to 5010 Cloud Infrastructure');
  assert(awsMatch?.autoApproved === true, 'AWS rule has autoApprove set to true');

  // Test Split Rule (Cell Phone & Internet: 80% Biz / 20% Personal)
  const phoneTx: RawBankTransaction = {
    id: 'tx-verizon-1',
    date: '2026-06-05',
    merchant: 'Verizon Wireless',
    description: 'MONTHLY CELLULAR & FIBER',
    amountUSD: -500,
    bankAccount: '1010'
  };
  const phoneMatch = rules.evaluateTransaction(phoneTx);
  assert(phoneMatch !== null, 'Verizon transaction matched a rule');
  assert(phoneMatch?.splitPostings.length === 2, 'Split rule yielded 2 split postings');
  assert(phoneMatch?.splitPostings[0].amountUSD === 400, 'Split posting 1 (80% business) is $400');
  assert(phoneMatch?.splitPostings[0].isTaxDeductible === true, 'Split posting 1 is tax deductible');
  assert(phoneMatch?.splitPostings[1].amountUSD === 100, 'Split posting 2 (20% personal) is $100');
  assert(phoneMatch?.splitPostings[1].isTaxDeductible === false, 'Split posting 2 is non-deductible');

  // -------------------------------------------------------------
  // TEST 3: Financial Statements Engine (Classified BS & Cash Flows)
  // -------------------------------------------------------------
  console.log('\n--- TEST 3: Comprehensive Financial Statements Engine ---');
  const pnl = FinancialStatementsEngine.generateIncomeStatement(coa, 'FY 2026');
  assert(pnl.grossProfit > 0, `Gross Profit calculated: $${pnl.grossProfit.toLocaleString()}`);
  assert(pnl.netIncome > 0, `Net Income calculated: $${pnl.netIncome.toLocaleString()}`);

  const bs = FinancialStatementsEngine.generateClassifiedBalanceSheet(coa, pnl, '2026-12-31');
  assert(bs.totalAssets > 0, `Total Assets: $${bs.totalAssets.toLocaleString()}`);
  assert(bs.totalLiabilitiesAndEquity > 0, `Total Liabilities & Equity: $${bs.totalLiabilitiesAndEquity.toLocaleString()}`);
  assert(bs.workingCapitalUSD > 0, `Working Capital is positive: $${bs.workingCapitalUSD.toLocaleString()}`);
  assert(bs.currentRatio > 1.0, `Current ratio > 1.0 (${bs.currentRatio}x)`);

  const cf = FinancialStatementsEngine.generateStatementOfCashFlows(pnl, bs, 2850000, 'FY 2026');
  assert(cf.operatingActivities.netCashFromOperatingActivities !== 0, `Operating Cash Flow: $${cf.operatingActivities.netCashFromOperatingActivities.toLocaleString()}`);
  assert(cf.cashAtEndOfPeriod > 0, `Cash at end of period: $${cf.cashAtEndOfPeriod.toLocaleString()}`);
  assert(cf.cashReconciledToBalanceSheet === true, 'Cash flows statement perfectly reconciled to balance sheet cash');

  // -------------------------------------------------------------
  // TEST 4: Fixed Asset Register & MACRS Depreciation Engine
  // -------------------------------------------------------------
  console.log('\n--- TEST 4: Fixed Asset Register & MACRS Engine ---');
  const gpuAsset: FixedAsset = {
    id: 'asset-gpu-cluster',
    assetTag: 'AST-H100-01',
    description: 'Nvidia H100 GPU AI Training Cluster',
    acquisitionDate: '2026-01-10',
    costBasisUSD: 100000,
    salvageValueUSD: 5000,
    propertyClass: '5_YEAR',
    section179ElectedUSD: 0,
    bonusDepreciationPercent: 20, // 2026 statutory bonus rate
    glAssetAccount: '1500',
    glAccumDepAccount: '1510',
    businessUsePercent: 100
  };

  const schedule = FixedAssetEngine.generateSchedule(gpuAsset, 2026);
  assert(schedule.bonusDepreciationUSD === 20000, `20% Bonus Depreciation on $100k basis is $20,000 (got $${schedule.bonusDepreciationUSD})`);
  assert(schedule.depreciableMacrsBasisUSD === 80000, `Remaining MACRS basis is $80,000 (got $${schedule.depreciableMacrsBasisUSD})`);
  assert(schedule.annualSchedules.length === 6, '5-Year MACRS generates 6 annual schedules under half-year convention');
  assert(schedule.annualSchedules[0].macrsRatePercent === 20.0, 'Year 1 5-Year MACRS rate is 20.0%');
  assert(schedule.annualSchedules[0].depreciationExpenseUSD === 16000, `Year 1 MACRS expense is 20% of $80k = $16,000 (got $${schedule.annualSchedules[0].depreciationExpenseUSD})`);

  // -------------------------------------------------------------
  // TEST 5: IRS Schedule C (Form 1040) Engine
  // -------------------------------------------------------------
  console.log('\n--- TEST 5: IRS Schedule C Engine ---');
  const schedCInput: ScheduleCInput = {
    taxYear: 2026,
    proprietorName: 'Jane Doe',
    proprietorSSN: '***-**-1234',
    businessName: 'Apex AI Software',
    principalActivityOrProfession: 'Software Development',
    naicsCode: '541511',
    accountingMethod: 'ACCRUAL',
    grossReceiptsOrSales: 300000,
    returnsAndAllowances: 0,
    otherIncome: 0,
    inventoryAtBeginningOfYear: 0,
    purchasesLessPersonalCost: 0,
    costOfLaborDirect: 25000,
    materialsAndSuppliesDirect: 5000,
    otherCostsCOGS: 10000,
    inventoryAtEndOfYear: 0,
    advertising: 12000,
    carAndTruckExpenses: 0,
    commissionsAndFees: 2000,
    contractLabor1099: 20000,
    depreciationAndSection179: 10000,
    employeeBenefitPrograms: 0,
    insuranceOtherThanHealth: 3000,
    mortgageInterest: 0,
    otherInterest: 1000,
    legalAndProfessionalServices: 6000,
    officeExpense: 5000,
    pensionAndProfitSharing: 0,
    rentVehiclesMachinery: 0,
    rentOtherBusinessProperty: 18000,
    repairsAndMaintenance: 1500,
    supplies: 2500,
    taxesAndLicenses: 2000,
    travel: 6000,
    totalMealsRaw: 4000, // 50% disallowance should give $2,000 deductible
    utilities: 3000,
    wagesLessEmploymentCredits: 40000,
    otherExpensesLine27a: [{ description: 'Software SaaS', amount: 8000 }],
    vehicleMileageBusiness: 10000,
    vehicleMileageCommuting: 2000,
    vehicleMileageOtherPersonal: 3000
  };

  const schedCReport = ScheduleCEngine.generateScheduleC(schedCInput);
  assert(schedCReport.partI_GrossIncomeLine7 === 260000, `Gross Income (300k - 40k COGS) is $260,000 (got $${schedCReport.partI_GrossIncomeLine7})`);
  assert(schedCReport.partII_Expenses.deductibleMeals50PercentLine24b === 2000, `50% meal disallowance calculated ($2,000 deductible from $4,000 raw)`);
  assert(schedCReport.partII_Expenses.carAndTruckExpensesLine9 === 6700, `Standard mileage on 10,000 miles @ 67¢ is $6,700 (got $${schedCReport.partII_Expenses.carAndTruckExpensesLine9})`);
  assert(schedCReport.netProfitOrLossLine31 > 0, `Net profit on Line 31 is positive: $${schedCReport.netProfitOrLossLine31.toLocaleString()}`);
  assert(schedCReport.selfEmploymentTaxEstimateSE.totalSelfEmploymentTax > 0, `Self-employment tax computed: $${schedCReport.selfEmploymentTaxEstimateSE.totalSelfEmploymentTax.toLocaleString()}`);

  // -------------------------------------------------------------
  // TEST 6: Form 1120 & Schedule M-1 Reconciliation Engine
  // -------------------------------------------------------------
  console.log('\n--- TEST 6: Form 1120 & Schedule M-1 Engine ---');
  const form1120Input: Form1120Input = {
    taxYear: 2026,
    corporationName: 'Liquid Core Corp',
    employerIdentificationNumber: '12-3456789',
    dateIncorporated: '2023-01-01',
    stateOfIncorporation: 'DE',
    totalAssetsUSD: 2500000,
    grossReceiptsLine1a: 2000000,
    returnsAndAllowancesLine1b: 0,
    costOfGoodsSoldLine2: 200000,
    dividendsLine4: 0,
    interestIncomeLine5: 50000,
    grossRentsLine6: 0,
    capitalGainNetIncomeLine8: 0,
    otherIncomeLine10: 0,
    officerCompensationLine12: 250000,
    salariesAndWagesLine13: 600000,
    repairsAndMaintenanceLine14: 10000,
    badDebtsLine15: 0,
    rentsLine16: 80000,
    taxesAndLicensesLine17: 20000,
    interestExpenseLine18: 15000,
    charitableContributionsLine19: 5000,
    taxDepreciationLine20: 30000,
    advertisingLine22: 60000,
    pensionPlansLine23: 15000,
    employeeBenefitsLine24: 35000,
    otherDeductionsLine26: 120000,
    priorNolCarryforwardUSD: 50000,
    netIncomePerBooks: 515000,
    federalIncomeTaxRecordedOnBooks: 85000,
    bookDepreciationAmount: 30000,
    rawMealsRecordedOnBooks: 20000, // 50% disallowed = $10,000 addback
    nondeductibleFinesOrPenalties: 0,
    taxExemptInterestIncome: 0,
    section174DomesticRdDifference: 0
  };

  const form1120Report = Form1120Engine.generateForm1120(form1120Input);
  assert(form1120Report.totalIncomeLine11 === 1850000, `Total Income is $1,850,000 (got $${form1120Report.totalIncomeLine11})`);
  assert(form1120Report.taxableIncomeLine30 > 0, `Taxable income computed: $${form1120Report.taxableIncomeLine30.toLocaleString()}`);
  assert(form1120Report.totalTaxLine31 === Number((form1120Report.taxableIncomeLine30 * 0.21).toFixed(2)), 'Corporate income tax strictly 21% flat');
  assert(form1120Report.scheduleM1Reconciliation.isReconciled === true, 'Schedule M-1 Book-to-Tax Reconciliation balances with $0.00 variance');

  // -------------------------------------------------------------
  // TEST 7: Form 1120-S & Schedule K-1 Engine
  // -------------------------------------------------------------
  console.log('\n--- TEST 7: Form 1120-S & Schedule K-1 Engine ---');
  const form1120SInput: Form1120SInput = {
    taxYear: 2026,
    sCorpName: 'Alpha Pass-Through Inc.',
    ein: '98-7654321',
    dateIncorporated: '2024-01-01',
    sElectionEffectiveDate: '2024-01-01',
    grossReceiptsLine1a: 1500000,
    returnsAndAllowancesLine1b: 0,
    costOfGoodsSoldLine2: 150000,
    otherIncomeLine5: 0,
    officerCompensationLine7: 180000,
    salariesAndWagesLine8: 450000,
    repairsLine9: 5000,
    rentsLine11: 48000,
    taxesAndLicensesLine12: 12000,
    interestExpenseLine13: 8000,
    depreciationLine14: 15000,
    advertisingLine16: 40000,
    pensionLine17: 10000,
    employeeBenefitsLine18: 20000,
    otherDeductionsLine19: 62000,
    interestIncomeScheduleK4: 25000,
    ordinaryDividendsScheduleK5a: 0,
    netLongTermCapitalGainScheduleK8a: 20000,
    section179DeductionScheduleK11: 20000,
    charitableContributionsScheduleK12a: 6000,
    unadjustedBasisQualifiedPropertyUBIA: 100000,
    shareholders: [
      { id: 's1', name: 'Alice (70%)', tinOrSSN: '***-**-1111', address: 'SF, CA', sharesOwned: 70, totalSharesOutstanding: 100, ownershipPercentage: 70 },
      { id: 's2', name: 'Bob (30%)', tinOrSSN: '***-**-2222', address: 'Austin, TX', sharesOwned: 30, totalSharesOutstanding: 100, ownershipPercentage: 30 }
    ]
  };

  const form1120SReport = Form1120SEngine.generateForm1120S(form1120SInput);
  assert(form1120SReport.shareholderK1s.length === 2, 'Generated 2 shareholder K-1s');
  const aliceK1 = form1120SReport.shareholderK1s[0];
  const bobK1 = form1120SReport.shareholderK1s[1];
  const totalAllocated = aliceK1.box1_OrdinaryBusinessIncome + bobK1.box1_OrdinaryBusinessIncome;
  assert(Math.abs(totalAllocated - form1120SReport.ordinaryBusinessIncomeLine21) < 0.05, '100% distribution conservation across shareholders');
  assert(aliceK1.box17_Section199AInfo.qualifiedBusinessIncome > 0, 'QBI info populated on Box 17');

  // -------------------------------------------------------------
  // TEST 8: Form 1065 & Partner K-1 Engine
  // -------------------------------------------------------------
  console.log('\n--- TEST 8: Form 1065 & Partner K-1 Engine ---');
  const form1065Input: Form1065Input = {
    taxYear: 2026,
    partnershipName: 'SentAI Partners LP',
    ein: '11-2233445',
    principalBusinessActivity: 'Consulting',
    grossReceiptsLine1a: 1000000,
    returnsLine1b: 0,
    costOfGoodsSoldLine2: 80000,
    otherIncomeLine4: 5000,
    salariesAndWagesLine9: 250000,
    guaranteedPaymentsToPartnersLine10: 150000,
    rentExpenseLine13: 40000,
    taxesAndLicensesLine14: 10000,
    interestExpenseLine15: 5000,
    taxDepreciationLine16a: 12000,
    otherDeductionsLine20: 48000,
    interestIncomeScheduleK5: 15000,
    netLongTermCapitalGainScheduleK9a: 30000,
    charitableContributionsScheduleK13a: 10000,
    section179DeductionScheduleK12: 15000,
    partners: [
      { id: 'p1', name: 'Partner 1 (50%)', tinOrSSN: '***-**-3333', isGeneralPartner: true, profitSharePercentage: 50, lossSharePercentage: 50, capitalSharePercentage: 50, beginningCapitalUSD: 200000, capitalContributedDuringYearUSD: 25000, withdrawalsAndDistributionsUSD: 50000, guaranteedPaymentsUSD: 100000 },
      { id: 'p2', name: 'Partner 2 (50%)', tinOrSSN: '***-**-4444', isGeneralPartner: false, profitSharePercentage: 50, lossSharePercentage: 50, capitalSharePercentage: 50, beginningCapitalUSD: 200000, capitalContributedDuringYearUSD: 25000, withdrawalsAndDistributionsUSD: 50000, guaranteedPaymentsUSD: 50000 }
    ]
  };

  const form1065Report = Form1065Engine.generateForm1065(form1065Input);
  assert(form1065Report.partnerK1s.length === 2, 'Generated 2 partner K-1s');
  assert(form1065Report.partnerK1s[0].itemL_CapitalAccount.endingCapitalAccount > 0, 'Item L ending capital account calculated correctly');

  // -------------------------------------------------------------
  // TEST 9: Form 4562 & Section 179 Phaseout Engine
  // -------------------------------------------------------------
  console.log('\n--- TEST 9: Form 4562 & Section 179 Phaseout Engine ---');
  // Test Section 179 phaseout when placed in service exceeds $3,050,000
  const form4562Input: Form4562Input = {
    taxYear: 2026,
    taxpayerName: 'High Scale Enterprise Corp',
    identifyingNumber: '99-8877665',
    businessTaxableIncomeBeforeSec179: 2000000,
    bonusDepreciationEligiblePercentage: 20,
    properties: [
      { id: 'prop-large', description: 'Datacenter Server Racks', datePlacedInService: '2026-03-01', costOrOtherBasis: 3250000, businessUsePercentage: 100, section179AmountElected: 1220000, recoveryClass: '5_YEAR', convention: 'HY', method: '200_DB' }
    ]
  };

  const form4562Report = Form4562Engine.generateForm4562(form4562Input);
  // Cost placed in service = $3,250,000 -> exceeds $3,050,000 threshold by $200,000 -> cap reduced from $1,220,000 to $1,020,000
  assert(form4562Report.partI_Section179.reductionInLimitationLine4 === 200000, `Reduction in Sec 179 limit is $200,000 (got $${form4562Report.partI_Section179.reductionInLimitationLine4})`);
  assert(form4562Report.partI_Section179.dollarLimitationForTaxYearLine5 === 1020000, `Dollar limitation reduced to $1,020,000 (got $${form4562Report.partI_Section179.dollarLimitationForTaxYearLine5})`);
  assert(form4562Report.partIV_SummaryTotalDepreciationLine22 > 0, 'Form 4562 Line 22 total depreciation computed');

  // -------------------------------------------------------------
  // TEST 10: Section 199A QBI Engine (20% Pass-Through & SSTB)
  // -------------------------------------------------------------
  console.log('\n--- TEST 10: Section 199A QBI Engine ---');
  // Scenario A: Under threshold ($150,000 income < $191,950 Single limit) -> Full 20%
  const qbiInputUnder: QbiEvaluationInput = {
    taxYear: 2026,
    filingStatus: 'SINGLE',
    taxableIncomeBeforeQbi: 150000,
    netCapitalGains: 0,
    qualifiedBusinessIncome: 120000,
    w2WagesPaidByBusiness: 0,
    ubiaQualifiedProperty: 0,
    isSpecifiedServiceTradeOrBusiness: true // Even SSTB gets full deduction below threshold!
  };
  const qbiReportUnder = QbiEngine.calculateQbiDeduction(qbiInputUnder);
  assert(qbiReportUnder.finalQbiDeductionAllowedUSD === 24000, `Full 20% QBI allowed below threshold ($24,000 on $120k QBI, got $${qbiReportUnder.finalQbiDeductionAllowedUSD})`);

  // Scenario B: Above threshold SSTB ($300,000 income > $241,950 Single upper bound) -> Disallowed 100%
  const qbiInputOverSstb: QbiEvaluationInput = {
    ...qbiInputUnder,
    taxableIncomeBeforeQbi: 300000,
    isSpecifiedServiceTradeOrBusiness: true
  };
  const qbiReportOverSstb = QbiEngine.calculateQbiDeduction(qbiInputOverSstb);
  assert(qbiReportOverSstb.finalQbiDeductionAllowedUSD === 0, 'SSTB deduction fully disallowed above upper threshold ($0 allowed)');

  // -------------------------------------------------------------
  // TEST 11: Deductions Optimizer Engine (Vehicle, Home Office, Retirement)
  // -------------------------------------------------------------
  console.log('\n--- TEST 11: Guided Deductions Optimizer Engine ---');
  // Vehicle comparison
  const vehInput: VehicleComparisonInput = {
    businessMiles: 15000,
    commutingMiles: 3000,
    personalMiles: 4000,
    actualGasAndOilUSD: 3500,
    actualInsuranceUSD: 2000,
    actualRepairsAndMaintenanceUSD: 1500,
    actualLeasePaymentsUSD: 4200,
    actualVehicleDepreciationUSD: 0,
    parkingAndTollsUSD: 300
  };
  const vehComp = DeductionOptimizerEngine.compareVehicleDeduction(vehInput);
  // Standard mileage = 15,000 * 0.67 + 300 = $10,350
  assert(vehComp.standardMileageDeductionUSD === 10350, `Standard mileage is $10,350 (got $${vehComp.standardMileageDeductionUSD})`);
  assert(vehComp.recommendedMethod !== undefined, `Vehicle recommendation made: ${vehComp.recommendedMethod}`);

  // Home office comparison
  const hoInput: HomeOfficeComparisonInput = {
    homeOfficeSquareFootage: 250,
    totalHomeSquareFootage: 2000,
    isRenter: true,
    annualRentUSD: 36000,
    annualMortgageInterestUSD: 0,
    annualRealEstateTaxesUSD: 0,
    annualHomeownerInsuranceUSD: 1000,
    annualUtilitiesUSD: 3600,
    annualRepairsAndMaintenanceUSD: 1200
  };
  const hoComp = DeductionOptimizerEngine.compareHomeOfficeDeduction(hoInput);
  // Simplified: 250 sq ft * $5 = $1,250
  assert(hoComp.simplifiedMethodDeductionUSD === 1250, `Simplified home office is $1,250 (got $${hoComp.simplifiedMethodDeductionUSD})`);
  // Actual: (250/2000 = 12.5%) * (36000 + 1000 + 3600 + 1200 = 41800) = $5,225
  assert(hoComp.actualMethodDeductionUSD === 5225, `Actual home office is $5,225 (got $${hoComp.actualMethodDeductionUSD})`);
  assert(hoComp.recommendedMethod === 'ACTUAL_EXPENSES', 'Actual expenses method recommended for higher deduction');

  // Retirement optimization
  const retInput: RetirementOptimizationInput = {
    netSelfEmploymentProfitUSD: 150000,
    taxpayerAge: 35
  };
  const retComp = DeductionOptimizerEngine.optimizeRetirementContributions(retInput);
  assert(retComp.solo401kMaxTotalContributionUSD > retComp.sepIraMaxContributionUSD, 'Solo 401(k) provides higher tax shelter than SEP-IRA');
  assert(retComp.recommendedRetirementPlan === 'SOLO_401K', 'Solo 401(k) recommended for self-employed founder');

  // -------------------------------------------------------------
  // TEST 12: AI CFO Co-Pilot Tools Integration
  // -------------------------------------------------------------
  console.log('\n--- TEST 12: AI CFO Co-Pilot Tools Integration ---');
  const toolNames = CFO_AGENT_TOOL_DEFINITIONS.map(t => t.name);
  assert(toolNames.includes('generate_schedule_c'), 'generate_schedule_c tool registered');
  assert(toolNames.includes('generate_form_1120'), 'generate_form_1120 tool registered');
  assert(toolNames.includes('calculate_qbi_deduction'), 'calculate_qbi_deduction tool registered');
  assert(toolNames.includes('generate_cash_flow_statement'), 'generate_cash_flow_statement tool registered');
  assert(toolNames.includes('evaluate_deductions_optimizer'), 'evaluate_deductions_optimizer tool registered');

  // Execute tool through AI router
  const qbiReport = await CfoAgentToolsRouter.executeTool('calculate_qbi_deduction', {
    qbiAmount: 100000
  });
  assert(qbiReport !== null && typeof qbiReport === 'object', 'AI CFO router successfully executed calculate_qbi_deduction');
  assert(qbiReport.finalQbiDeductionAllowedUSD > 0, `AI CFO tool returned QBI deduction: $${qbiReport.finalQbiDeductionAllowedUSD.toLocaleString()}`);

  console.log('\n================================================================');
  console.log('🎉 ALL QUICKBOOKS & TURBOTAX PARITY ASSERTIONS PASSED (100%)');
  console.log('================================================================\n');
}

runParityVerification().catch(err => {
  console.error('\n❌ VERIFICATION TEST FAILED:', err);
  process.exit(1);
});

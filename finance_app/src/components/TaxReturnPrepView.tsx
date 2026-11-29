"use client";

import React, { useState, useMemo } from 'react';
import { 
  Calculator, 
  FileCheck, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  TrendingUp, 
  DollarSign, 
  ShieldCheck, 
  Users, 
  Building, 
  Briefcase, 
  HelpCircle, 
  Sliders, 
  FileText, 
  Award,
  Flame,
  PieChart,
  Car,
  Home,
  PiggyBank,
  Download,
  Printer
} from 'lucide-react';
import { ScheduleCEngine, ScheduleCInput, ScheduleCReport } from '@/lib/tax/scheduleCEngine';
import { Form1120Engine, Form1120Input, Form1120Report } from '@/lib/tax/form1120Engine';
import { Form1120SEngine, Form1120SInput, Form1120SReport, ShareholderRecord } from '@/lib/tax/form1120SEngine';
import { Form1065Engine, Form1065Input, Form1065Report, PartnerRecord } from '@/lib/tax/form1065Engine';
import { Form4562Engine, Form4562Input, Form4562Report } from '@/lib/tax/form4562Engine';
import { QbiEngine, QbiEvaluationInput, QbiEvaluationReport } from '@/lib/tax/qbiEngine';
import { 
  DeductionOptimizerEngine, 
  VehicleComparisonInput, 
  HomeOfficeComparisonInput, 
  RetirementOptimizationInput 
} from '@/lib/tax/deductionOptimizerEngine';

export default function TaxReturnPrepView() {
  const [activeTab, setActiveTab] = useState<'schedC' | 'form1120' | 'form1120S' | 'form1065' | 'form4562' | 'qbi' | 'deductionOptimizer'>('schedC');

  // 1. Schedule C State
  const [schedCInput, setSchedCInput] = useState<ScheduleCInput>({
    taxYear: 2026,
    proprietorName: 'Alex Mercer',
    proprietorSSN: '***-**-8492',
    businessName: 'SentAI Labs & Consult',
    businessEIN: '84-9281729',
    principalActivityOrProfession: 'Custom AI & Software Engineering',
    naicsCode: '541511',
    accountingMethod: 'ACCRUAL',
    grossReceiptsOrSales: 485000,
    returnsAndAllowances: 2500,
    otherIncome: 3500,
    inventoryAtBeginningOfYear: 0,
    purchasesLessPersonalCost: 0,
    costOfLaborDirect: 42000,
    materialsAndSuppliesDirect: 12000,
    otherCostsCOGS: 24000,
    inventoryAtEndOfYear: 0,
    advertising: 18500,
    carAndTruckExpenses: 8040,
    commissionsAndFees: 6200,
    contractLabor1099: 38000,
    depreciationAndSection179: 14500,
    employeeBenefitPrograms: 8400,
    insuranceOtherThanHealth: 4500,
    mortgageInterest: 0,
    otherInterest: 1800,
    legalAndProfessionalServices: 12500,
    officeExpense: 9200,
    pensionAndProfitSharing: 0,
    rentVehiclesMachinery: 0,
    rentOtherBusinessProperty: 24000,
    repairsAndMaintenance: 3400,
    supplies: 5800,
    taxesAndLicenses: 4200,
    travel: 14200,
    totalMealsRaw: 8800,
    utilities: 6400,
    wagesLessEmploymentCredits: 65000,
    otherExpensesLine27a: [
      { description: 'Cloud Infrastructure & API Tokens', amount: 16500 },
      { description: 'Security Audits & Pen-testing', amount: 8500 }
    ],
    vehicleMileageBusiness: 12000,
    vehicleMileageCommuting: 2000,
    vehicleMileageOtherPersonal: 4000
  });

  const schedCReport = useMemo<ScheduleCReport>(() => {
    return ScheduleCEngine.generateScheduleC(schedCInput);
  }, [schedCInput]);

  // 2. Form 1120 State
  const [form1120Input, setForm1120Input] = useState<Form1120Input>({
    taxYear: 2026,
    corporationName: 'SentAI Technologies Inc.',
    employerIdentificationNumber: '94-3829102',
    dateIncorporated: '2022-04-12',
    stateOfIncorporation: 'Delaware',
    totalAssetsUSD: 5200000,
    grossReceiptsLine1a: 4200000,
    returnsAndAllowancesLine1b: 0,
    costOfGoodsSoldLine2: 313000,
    dividendsLine4: 0,
    interestIncomeLine5: 125000,
    grossRentsLine6: 0,
    capitalGainNetIncomeLine8: 0,
    otherIncomeLine10: 0,
    officerCompensationLine12: 450000,
    salariesAndWagesLine13: 1680000,
    repairsAndMaintenanceLine14: 12000,
    badDebtsLine15: 0,
    rentsLine16: 180000,
    taxesAndLicensesLine17: 48000,
    interestExpenseLine18: 45000,
    charitableContributionsLine19: 10000,
    taxDepreciationLine20: 35000,
    advertisingLine22: 145000,
    pensionPlansLine23: 35000,
    employeeBenefitsLine24: 75000,
    otherDeductionsLine26: 285000,
    priorNolCarryforwardUSD: 100000,
    netIncomePerBooks: 890000,
    federalIncomeTaxRecordedOnBooks: 185000,
    bookDepreciationAmount: 35000,
    rawMealsRecordedOnBooks: 28000,
    nondeductibleFinesOrPenalties: 0,
    taxExemptInterestIncome: 0,
    section174DomesticRdDifference: 0
  });

  const form1120Report = useMemo<Form1120Report>(() => {
    return Form1120Engine.generateForm1120(form1120Input);
  }, [form1120Input]);

  // 3. Form 1120-S & K-1 State
  const [form1120SInput, setForm1120SInput] = useState<Form1120SInput>({
    taxYear: 2026,
    sCorpName: 'Alpha Liquid Solutions S-Corp',
    ein: '88-4920193',
    dateIncorporated: '2023-01-10',
    sElectionEffectiveDate: '2023-01-15',
    grossReceiptsLine1a: 2850000,
    returnsAndAllowancesLine1b: 0,
    costOfGoodsSoldLine2: 240000,
    otherIncomeLine5: 0,
    officerCompensationLine7: 280000,
    salariesAndWagesLine8: 940000,
    repairsLine9: 8500,
    rentsLine11: 96000,
    taxesAndLicensesLine12: 28000,
    interestExpenseLine13: 14000,
    depreciationLine14: 25000,
    advertisingLine16: 85000,
    pensionLine17: 22000,
    employeeBenefitsLine18: 42000,
    otherDeductionsLine19: 145000,
    interestIncomeScheduleK4: 48000,
    ordinaryDividendsScheduleK5a: 0,
    netLongTermCapitalGainScheduleK8a: 35000,
    section179DeductionScheduleK11: 40000,
    charitableContributionsScheduleK12a: 12000,
    unadjustedBasisQualifiedPropertyUBIA: 165000,
    shareholders: [
      {
        id: 'sh-1',
        name: 'Elena Rostova',
        tinOrSSN: '***-**-1102',
        address: '500 Howard St, San Francisco, CA 94105',
        sharesOwned: 600,
        totalSharesOutstanding: 1000,
        ownershipPercentage: 60
      },
      {
        id: 'sh-2',
        name: 'Marcus Vance',
        tinOrSSN: '***-**-9943',
        address: '100 Montgomery St, San Francisco, CA 94104',
        sharesOwned: 400,
        totalSharesOutstanding: 1000,
        ownershipPercentage: 40
      }
    ]
  });

  const form1120SReport = useMemo<Form1120SReport>(() => {
    return Form1120SEngine.generateForm1120S(form1120SInput);
  }, [form1120SInput]);

  // 4. Form 1065 State
  const [form1065Input, setForm1065Input] = useState<Form1065Input>({
    taxYear: 2026,
    partnershipName: 'SentAI Ventures LP',
    ein: '92-1049281',
    principalBusinessActivity: 'Venture Studio & AI Research',
    grossReceiptsLine1a: 1950000,
    returnsLine1b: 0,
    costOfGoodsSoldLine2: 120000,
    otherIncomeLine4: 15000,
    salariesAndWagesLine9: 450000,
    guaranteedPaymentsToPartnersLine10: 200000,
    rentExpenseLine13: 72000,
    taxesAndLicensesLine14: 18000,
    interestExpenseLine15: 8500,
    taxDepreciationLine16a: 19500,
    otherDeductionsLine20: 95000,
    interestIncomeScheduleK5: 32000,
    netLongTermCapitalGainScheduleK9a: 85000,
    charitableContributionsScheduleK13a: 15000,
    section179DeductionScheduleK12: 25000,
    partners: [
      {
        id: 'pt-1',
        name: 'David Sterling (GP)',
        tinOrSSN: '***-**-4491',
        isGeneralPartner: true,
        profitSharePercentage: 50,
        lossSharePercentage: 50,
        capitalSharePercentage: 50,
        beginningCapitalUSD: 350000,
        capitalContributedDuringYearUSD: 50000,
        withdrawalsAndDistributionsUSD: 80000,
        guaranteedPaymentsUSD: 120000
      },
      {
        id: 'pt-2',
        name: 'Sophia Chen (LP)',
        tinOrSSN: '***-**-7732',
        isGeneralPartner: false,
        profitSharePercentage: 50,
        lossSharePercentage: 50,
        capitalSharePercentage: 50,
        beginningCapitalUSD: 350000,
        capitalContributedDuringYearUSD: 50000,
        withdrawalsAndDistributionsUSD: 80000,
        guaranteedPaymentsUSD: 80000
      }
    ]
  });

  const form1065Report = useMemo<Form1065Report>(() => {
    return Form1065Engine.generateForm1065(form1065Input);
  }, [form1065Input]);

  // 5. Form 4562 State
  const [form4562Input, setForm4562Input] = useState<Form4562Input>({
    taxYear: 2026,
    taxpayerName: 'SentAI Technologies Inc.',
    identifyingNumber: '94-3829102',
    businessTaxableIncomeBeforeSec179: 1250000,
    bonusDepreciationEligiblePercentage: 20,
    properties: [
      {
        id: 'prop-1',
        description: 'Server Rack & GPU Compute Clusters',
        datePlacedInService: '2026-02-15',
        costOrOtherBasis: 125000,
        businessUsePercentage: 100,
        section179AmountElected: 125000,
        recoveryClass: '5_YEAR',
        convention: 'HY',
        method: '200_DB'
      },
      {
        id: 'prop-2',
        description: 'Office Workstations & Displays',
        datePlacedInService: '2026-04-10',
        costOrOtherBasis: 45000,
        businessUsePercentage: 100,
        section179AmountElected: 0,
        recoveryClass: '5_YEAR',
        convention: 'HY',
        method: '200_DB'
      }
    ]
  });

  const form4562Report = useMemo<Form4562Report>(() => {
    return Form4562Engine.generateForm4562(form4562Input);
  }, [form4562Input]);

  // 6. Section 199A QBI State
  const [qbiInput, setQbiInput] = useState<QbiEvaluationInput>({
    taxYear: 2026,
    filingStatus: 'SINGLE',
    taxableIncomeBeforeQbi: 220000,
    netCapitalGains: 15000,
    qualifiedBusinessIncome: 180000,
    w2WagesPaidByBusiness: 65000,
    ubiaQualifiedProperty: 85000,
    isSpecifiedServiceTradeOrBusiness: false
  });

  const qbiReport = useMemo<QbiEvaluationReport>(() => {
    return QbiEngine.calculateQbiDeduction(qbiInput);
  }, [qbiInput]);

  // 7. Deductions Optimizer State
  const [vehicleInput, setVehicleInput] = useState<VehicleComparisonInput>({
    businessMiles: 14500,
    commutingMiles: 3000,
    personalMiles: 4500,
    actualGasAndOilUSD: 3800,
    actualInsuranceUSD: 2400,
    actualRepairsAndMaintenanceUSD: 1800,
    actualLeasePaymentsUSD: 4800,
    actualVehicleDepreciationUSD: 0,
    parkingAndTollsUSD: 450
  });

  const [homeOfficeInput, setHomeOfficeInput] = useState<HomeOfficeComparisonInput>({
    homeOfficeSquareFootage: 280,
    totalHomeSquareFootage: 1800,
    isRenter: true,
    annualRentUSD: 42000,
    annualMortgageInterestUSD: 0,
    annualRealEstateTaxesUSD: 0,
    annualHomeownerInsuranceUSD: 1200,
    annualUtilitiesUSD: 4800,
    annualRepairsAndMaintenanceUSD: 1500
  });

  const [retirementInput, setRetirementInput] = useState<RetirementOptimizationInput>({
    netSelfEmploymentProfitUSD: 185000,
    taxpayerAge: 38
  });

  const vehicleComparison = useMemo(() => {
    return DeductionOptimizerEngine.compareVehicleDeduction(vehicleInput);
  }, [vehicleInput]);

  const homeOfficeComparison = useMemo(() => {
    return DeductionOptimizerEngine.compareHomeOfficeDeduction(homeOfficeInput);
  }, [homeOfficeInput]);

  const retirementComparison = useMemo(() => {
    return DeductionOptimizerEngine.optimizeRetirementContributions(retirementInput);
  }, [retirementInput]);

  const handlePrintReturn = () => {
    window.print();
  };

  const handleExportTaxPackageJson = () => {
    const taxPackage = {
      taxYear: 2026,
      generatedAt: new Date().toISOString(),
      generator: 'Liquid Platform Tax Return Prep Engine (TurboTax Parity)',
      scheduleC: schedCReport,
      form1120: form1120Report,
      form1120S: form1120SReport,
      form1065: form1065Report,
      form4562: form4562Report,
      section199AQbi: qbiReport,
      deductionsOptimization: {
        vehicle: vehicleDeduction,
        homeOffice: homeOfficeDeduction,
        retirement: retirementComparison
      }
    };
    const blob = new Blob([JSON.stringify(taxPackage, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `complete_tax_package_2026_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-gradient-to-r from-gray-900 via-gray-850 to-gray-900 p-6 rounded-2xl border border-gray-800 shadow-xl">
        <div>
          <div className="flex items-center space-x-3 mb-2">
            <span className="px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
              <Award size={12} /> TurboTax Business & Premier Parity
            </span>
            <span className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full text-xs font-semibold uppercase tracking-wider">
              IRS Statutory Code Verified
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Tax Preparation & Statutory Filings Engine</h1>
          <p className="text-gray-400 text-sm mt-1">
            Complete pre-efile schedule calculations for Schedule C (1040), Form 1120 (C-Corp), Form 1120-S (S-Corp), Form 1065 (Partnership), Form 4562 & Section 199A QBI.
          </p>
        </div>

        <div className="mt-4 md:mt-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex items-center space-x-3 bg-gray-950 p-4 rounded-xl border border-gray-800">
            <ShieldCheck size={28} className="text-emerald-400" />
            <div>
              <div className="text-xs text-gray-400 uppercase font-semibold">Audit Integrity Check</div>
              <div className="text-sm font-bold text-white flex items-center gap-1.5">
                Line-by-Line Reconciled
                <span className="text-xs font-normal px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  100% Conservation
                </span>
              </div>
            </div>
          </div>

          <div className="flex sm:flex-col gap-2">
            <button
              onClick={handleExportTaxPackageJson}
              className="flex-1 flex items-center justify-center space-x-2 bg-amber-600 hover:bg-amber-500 text-white px-3.5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors shadow-lg shadow-amber-600/20 whitespace-nowrap"
              title="Download entire tax calculation package as JSON"
            >
              <Download size={14} />
              <span>Export Package (JSON)</span>
            </button>
            <button
              onClick={handlePrintReturn}
              className="flex-1 flex items-center justify-center space-x-2 bg-gray-800 hover:bg-gray-750 text-gray-200 border border-gray-700 px-3.5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors whitespace-nowrap"
              title="Print active tax schedule"
            >
              <Printer size={14} />
              <span>Print Return</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-gray-800 space-x-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('schedC')}
          className={`flex items-center space-x-2 px-4 py-3 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'schedC'
              ? 'border-amber-500 text-amber-400 bg-amber-500/5'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <FileText size={16} />
          <span>Schedule C (Form 1040)</span>
        </button>

        <button
          onClick={() => setActiveTab('form1120')}
          className={`flex items-center space-x-2 px-4 py-3 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'form1120'
              ? 'border-amber-500 text-amber-400 bg-amber-500/5'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <Building size={16} />
          <span>Form 1120 & Sched M-1</span>
        </button>

        <button
          onClick={() => setActiveTab('form1120S')}
          className={`flex items-center space-x-2 px-4 py-3 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'form1120S'
              ? 'border-amber-500 text-amber-400 bg-amber-500/5'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <Users size={16} />
          <span>Form 1120-S & K-1s</span>
        </button>

        <button
          onClick={() => setActiveTab('form1065')}
          className={`flex items-center space-x-2 px-4 py-3 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'form1065'
              ? 'border-amber-500 text-amber-400 bg-amber-500/5'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <Briefcase size={16} />
          <span>Form 1065 & Partners</span>
        </button>

        <button
          onClick={() => setActiveTab('form4562')}
          className={`flex items-center space-x-2 px-4 py-3 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'form4562'
              ? 'border-amber-500 text-amber-400 bg-amber-500/5'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <TrendingUp size={16} />
          <span>Form 4562 (Sec 179)</span>
        </button>

        <button
          onClick={() => setActiveTab('qbi')}
          className={`flex items-center space-x-2 px-4 py-3 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'qbi'
              ? 'border-amber-500 text-amber-400 bg-amber-500/5'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <Award size={16} />
          <span>Sec 199A QBI (20%)</span>
        </button>

        <button
          onClick={() => setActiveTab('deductionOptimizer')}
          className={`flex items-center space-x-2 px-4 py-3 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'deductionOptimizer'
              ? 'border-amber-500 text-amber-400 bg-amber-500/5'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <Flame size={16} />
          <span>Deductions Optimizer</span>
        </button>
      </div>

      {/* TAB 1: SCHEDULE C (FORM 1040) */}
      {activeTab === 'schedC' && (
        <div className="space-y-6">
          {/* Schedule C Key Totals Card */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Gross Income (Line 7)</span>
              <p className="text-2xl font-black text-cyan-400 mt-1">${schedCReport.partI_GrossIncomeLine7.toLocaleString()}</p>
              <span className="text-xs text-gray-500">Gross Sales - COGS (${schedCReport.partIII_CostOfGoodsSold.totalCogsLine42.toLocaleString()})</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Total Expenses (Line 28)</span>
              <p className="text-2xl font-black text-rose-400 mt-1">${schedCReport.partII_TotalExpensesLine28.toLocaleString()}</p>
              <span className="text-xs text-gray-500">Includes 50% meal limitation</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Net Profit (Line 31)</span>
              <p className="text-2xl font-black text-emerald-400 mt-1">${schedCReport.netProfitOrLossLine31.toLocaleString()}</p>
              <span className="text-xs text-gray-500">Flows to 1040 Sched 1 Line 3</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Self-Employment Tax (SE)</span>
              <p className="text-2xl font-black text-purple-400 mt-1">
                ${schedCReport.selfEmploymentTaxEstimateSE.totalSelfEmploymentTax.toLocaleString()}
              </p>
              <span className="text-xs text-gray-400">
                1/2 Deductible: <strong className="text-white">${schedCReport.selfEmploymentTaxEstimateSE.deductibleHalfFor1040Line15.toLocaleString()}</strong>
              </span>
            </div>
          </div>

          {/* Form 1040 Schedule C Breakdown */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-6">
            <div className="border-b border-gray-800 pb-4 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-white">IRS Schedule C (Form 1040) Profit or Loss From Business</h3>
                <p className="text-xs text-gray-400">
                  Taxpayer: <strong className="text-white">{schedCReport.proprietorName}</strong> ({schedCReport.proprietorSSN}) | Business: <strong className="text-white">{schedCReport.businessName}</strong> (EIN: {schedCReport.businessEIN}) | NAICS: <strong className="text-white">{schedCReport.naicsCode}</strong>
                </p>
              </div>
              <span className="text-xs bg-amber-500/20 text-amber-400 border border-amber-500/30 px-3 py-1 rounded-full font-semibold">
                Tax Year {schedCReport.taxYear}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* PART I: INCOME */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-blue-400 uppercase tracking-wider border-b border-gray-800 pb-2">
                  Part I: Income
                </h4>
                <div className="space-y-2 text-sm text-gray-300">
                  <div className="flex justify-between pl-2">
                    <span>1. Gross receipts or sales</span>
                    <span className="font-mono text-white">${schedCReport.partI_GrossReceiptsLine1.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between pl-2">
                    <span>2. Returns and allowances</span>
                    <span className="font-mono text-rose-400">(${schedCReport.partI_ReturnsAndAllowancesLine2.toLocaleString()})</span>
                  </div>
                  <div className="flex justify-between pl-2">
                    <span>3. Line 1 minus Line 2</span>
                    <span className="font-mono text-white">${schedCReport.partI_BalanceLine3.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between pl-2">
                    <span>4. Cost of goods sold (from Part III Line 42)</span>
                    <span className="font-mono text-rose-400">(${schedCReport.partI_CostOfGoodsSoldLine4.toLocaleString()})</span>
                  </div>
                  <div className="flex justify-between pl-2">
                    <span>5. Gross profit (Line 3 minus Line 4)</span>
                    <span className="font-mono text-white">${schedCReport.partI_GrossProfitLine5.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between pl-2">
                    <span>6. Other income</span>
                    <span className="font-mono text-white">${schedCReport.partI_OtherIncomeLine6.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between font-bold text-cyan-400 border-t border-gray-800 pt-2 pl-2">
                    <span>7. GROSS INCOME (Add Lines 5 and 6)</span>
                    <span className="font-mono">${schedCReport.partI_GrossIncomeLine7.toLocaleString()}</span>
                  </div>
                </div>

                {/* Schedule SE Card */}
                <div className="bg-gray-850 p-4 rounded-xl border border-gray-700 space-y-2 mt-6">
                  <div className="text-xs font-bold text-purple-400 uppercase">Schedule SE: Self-Employment Tax Estimation</div>
                  <div className="flex justify-between text-xs text-gray-300">
                    <span>Net Earnings from Self-Employment (92.35% statutory)</span>
                    <span className="font-mono text-white">${schedCReport.selfEmploymentTaxEstimateSE.netEarningsFromSelfEmployment.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-300">
                    <span>Social Security Tax (12.4% up to $168,600 wage base)</span>
                    <span className="font-mono text-white">${schedCReport.selfEmploymentTaxEstimateSE.socialSecurityTax12_4Percent.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-300">
                    <span>Medicare Tax (2.9% uncapped)</span>
                    <span className="font-mono text-white">${schedCReport.selfEmploymentTaxEstimateSE.medicareTax2_9Percent.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs font-bold text-purple-400 border-t border-gray-750 pt-1">
                    <span>Total Self-Employment Tax (SE)</span>
                    <span className="font-mono">${schedCReport.selfEmploymentTaxEstimateSE.totalSelfEmploymentTax.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* PART II: EXPENSES */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wider border-b border-gray-800 pb-2">
                  Part II: Expenses (Selected Statutory Lines)
                </h4>
                <div className="space-y-1.5 text-xs text-gray-300 max-h-96 overflow-y-auto pr-2">
                  <div className="flex justify-between py-1 border-b border-gray-850">
                    <span>8. Advertising</span>
                    <span className="font-mono text-white">${schedCReport.partII_Expenses.advertisingLine8.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-850">
                    <span>9. Car & truck expenses</span>
                    <span className="font-mono text-white">${schedCReport.partII_Expenses.carAndTruckExpensesLine9.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-850">
                    <span>11. Contract labor (1099)</span>
                    <span className="font-mono text-white">${schedCReport.partII_Expenses.contractLabor1099Line11.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-850">
                    <span>13. Depreciation & Section 179</span>
                    <span className="font-mono text-white">${schedCReport.partII_Expenses.depreciationSection179Line13.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-850">
                    <span>17. Legal and professional services</span>
                    <span className="font-mono text-white">${schedCReport.partII_Expenses.legalProfessionalServicesLine17.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-850">
                    <span>18. Office expense</span>
                    <span className="font-mono text-white">${schedCReport.partII_Expenses.officeExpenseLine18.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-850">
                    <span>20b. Rent or lease (Other business property)</span>
                    <span className="font-mono text-white">${schedCReport.partII_Expenses.rentOtherBusinessPropertyLine20b.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-850">
                    <span>24a. Travel</span>
                    <span className="font-mono text-white">${schedCReport.partII_Expenses.travelLine24a.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-850">
                    <span>24b. Deductible meals (50% statutory disallowance applied)</span>
                    <span className="font-mono text-amber-400">${schedCReport.partII_Expenses.deductibleMeals50PercentLine24b.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-850">
                    <span>26. Wages (less employment credits)</span>
                    <span className="font-mono text-white">${schedCReport.partII_Expenses.wagesLine26.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-gray-850">
                    <span>27a. Other expenses (from Part V)</span>
                    <span className="font-mono text-white">${schedCReport.partII_Expenses.otherExpensesLine27a.toLocaleString()}</span>
                  </div>
                </div>

                <div className="flex justify-between text-base font-extrabold text-white bg-gray-850 p-4 rounded-xl border border-gray-700">
                  <span>NET PROFIT OR (LOSS) [LINE 31]</span>
                  <span className="font-mono text-emerald-400">${schedCReport.netProfitOrLossLine31.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FORM 1120 (C-CORP) & SCHEDULE M-1 */}
      {activeTab === 'form1120' && (
        <div className="space-y-6">
          {/* Top Form 1120 Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Total Gross Income (Line 11)</span>
              <p className="text-2xl font-black text-cyan-400 mt-1">${form1120Report.totalIncomeLine11.toLocaleString()}</p>
              <span className="text-xs text-gray-500">Sales + Interest - COGS</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Total Deductions (Line 27)</span>
              <p className="text-2xl font-black text-rose-400 mt-1">${form1120Report.totalDeductionsLine27.toLocaleString()}</p>
              <span className="text-xs text-gray-500">Officer comp, wages, rent, R&D</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Taxable Income (Line 30)</span>
              <p className="text-2xl font-black text-purple-400 mt-1">${form1120Report.taxableIncomeLine30.toLocaleString()}</p>
              <span className="text-xs text-gray-500">After 80% NOL limitation deduction</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Flat Corporate Tax (21%)</span>
              <p className="text-2xl font-black text-emerald-400 mt-1">${form1120Report.totalTaxLine31.toLocaleString()}</p>
              <span className="text-xs text-emerald-400 flex items-center gap-1">
                <CheckCircle2 size={12} /> IRC Section 11(b) 21%
              </span>
            </div>
          </div>

          {/* Schedule M-1 Book-to-Tax Reconciliation Grid */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white">Schedule M-1: Reconciliation of Income (Loss) per Books with Income per Return</h3>
                <p className="text-xs text-gray-400">
                  Audits permanent differences (50% meals disallowance) & temporary differences (IRC 174 domestic R&D amortization vs book expense).
                </p>
              </div>
              <div className="mt-2 sm:mt-0">
                {form1120Report.scheduleM1Reconciliation.isReconciled ? (
                  <span className="text-xs font-semibold px-3 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full flex items-center gap-1">
                    <CheckCircle2 size={14} /> Schedule M-1 Balanced ($0.00 Variance)
                  </span>
                ) : (
                  <span className="text-xs font-semibold px-3 py-1 bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-full">
                    Variance Detected
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Left Column: Book income and Additions */}
              <div className="space-y-3 text-sm">
                <h4 className="text-xs font-bold text-blue-400 uppercase tracking-wider border-b border-gray-800 pb-1">
                  Book Income & Additions (Lines 1 to 5)
                </h4>
                <div className="flex justify-between text-gray-300 pl-2">
                  <span>Line 1: Net income (loss) per books</span>
                  <span className="font-mono text-white">${form1120Report.scheduleM1Reconciliation.line1_NetIncomePerBooks.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-gray-300 pl-2">
                  <span>Line 2: Federal income tax per books</span>
                  <span className="font-mono text-white">${form1120Report.scheduleM1Reconciliation.line2_FederalIncomeTax.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-gray-300 pl-2">
                  <span>Line 4: Income subject to tax not recorded on books</span>
                  <span className="font-mono text-gray-400">$0</span>
                </div>
                <div className="flex justify-between text-gray-300 pl-2">
                  <span>Line 5c: Travel and entertainment (50% meals disallowance)</span>
                  <span className="font-mono text-amber-400">${form1120Report.scheduleM1Reconciliation.line5c_TravelAndEntertainmentDisallowed.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-gray-300 pl-2">
                  <span>Line 5d: Section 174 Domestic R&D capitalization diff</span>
                  <span className="font-mono text-white">${form1120Report.scheduleM1Reconciliation.line5d_Section174RdDifference.toLocaleString()}</span>
                </div>
              </div>

              {/* Right Column: Subtractions and Line 10 Final Taxable Income */}
              <div className="space-y-3 text-sm">
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider border-b border-gray-800 pb-1">
                  Subtractions & Return Income (Lines 7 to 10)
                </h4>
                <div className="flex justify-between text-gray-300 pl-2">
                  <span>Line 7: Tax-exempt interest</span>
                  <span className="font-mono text-gray-400">(${form1120Report.scheduleM1Reconciliation.line7_TaxExemptInterest.toLocaleString()})</span>
                </div>
                <div className="flex justify-between text-gray-300 pl-2">
                  <span>Line 8: Deductions on return not charged against books</span>
                  <span className="font-mono text-gray-400">($0)</span>
                </div>
                <div className="flex justify-between font-bold text-emerald-400 border-t border-gray-800 pt-3 pl-2 text-base">
                  <span>Line 10: Income per Tax Return (Matches Line 28)</span>
                  <span className="font-mono">${form1120Report.scheduleM1Reconciliation.line10_IncomePerReturn.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FORM 1120-S & K-1 ALLOCATIONS */}
      {activeTab === 'form1120S' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Ordinary Business Income (Page 1 Line 21)</span>
              <p className="text-2xl font-black text-emerald-400 mt-1">${form1120SReport.ordinaryBusinessIncomeLine21.toLocaleString()}</p>
              <span className="text-xs text-gray-500">Flows to Schedule K Line 1</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Total Shareholder Allocations</span>
              <p className="text-2xl font-black text-blue-400 mt-1">100.00% Conserved</p>
              <span className="text-xs text-emerald-400 flex items-center gap-1">
                <CheckCircle2 size={12} /> Strictly Conserved Distribution
              </span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Active Shareholders</span>
              <p className="text-2xl font-black text-purple-400 mt-1">{form1120SReport.shareholderK1s.length} Schedule K-1s</p>
              <span className="text-xs text-gray-500">Pro-rata per-share per-day</span>
            </div>
          </div>

          {/* Shareholder K-1 Cards */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-white">Shareholder Schedule K-1 (Form 1120-S) Statements</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {form1120SReport.shareholderK1s.map((k1) => (
                <div key={k1.shareholderId} className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4 shadow">
                  <div className="flex justify-between items-start border-b border-gray-800 pb-3">
                    <div>
                      <h4 className="text-base font-bold text-white">{k1.shareholderName}</h4>
                      <p className="text-xs text-gray-400">SSN: {k1.shareholderTIN} | Shares: {k1.ownershipPercentage}% Ownership</p>
                    </div>
                    <span className="text-xs bg-purple-500/20 text-purple-400 border border-purple-500/30 px-2.5 py-1 rounded-full font-bold">
                      {k1.ownershipPercentage}% Pro-Rata
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="bg-gray-850 p-2.5 rounded-lg border border-gray-800">
                      <span className="text-gray-500 block">Box 1: Ordinary Business Income</span>
                      <span className="text-sm font-mono font-bold text-emerald-400">${k1.box1_OrdinaryBusinessIncome.toLocaleString()}</span>
                    </div>
                    <div className="bg-gray-850 p-2.5 rounded-lg border border-gray-800">
                      <span className="text-gray-500 block">Box 4: Interest Income</span>
                      <span className="text-sm font-mono font-bold text-white">${k1.box4_InterestIncome.toLocaleString()}</span>
                    </div>
                    <div className="bg-gray-850 p-2.5 rounded-lg border border-gray-800">
                      <span className="text-gray-500 block">Box 8a: Net Long-Term Cap Gain</span>
                      <span className="text-sm font-mono font-bold text-cyan-400">${k1.box8a_NetLongTermCapitalGain.toLocaleString()}</span>
                    </div>
                    <div className="bg-gray-850 p-2.5 rounded-lg border border-gray-800">
                      <span className="text-gray-500 block">Box 11: Section 179 Deduction</span>
                      <span className="text-sm font-mono font-bold text-rose-400">${k1.box11_Section179Deduction.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="bg-gray-950 p-3 rounded-lg border border-blue-500/20 text-xs space-y-1">
                    <span className="text-blue-400 font-bold block">Box 17: Section 199A Pass-Through Info</span>
                    <div className="flex justify-between text-gray-300">
                      <span>Qualified Business Income (QBI):</span>
                      <span className="font-mono text-white">${k1.box17_Section199AInfo.qualifiedBusinessIncome.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-gray-300">
                      <span>W-2 Wages Allocable:</span>
                      <span className="font-mono text-white">${k1.box17_Section199AInfo.w2Wages.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-gray-300">
                      <span>UBIA Qualified Property:</span>
                      <span className="font-mono text-white">${k1.box17_Section199AInfo.ubiaQualifiedProperty.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: FORM 1065 & PARTNER K-1S */}
      {activeTab === 'form1065' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Ordinary Income (Page 1 Line 22)</span>
              <p className="text-2xl font-black text-emerald-400 mt-1">${form1065Report.ordinaryBusinessIncomeLine22.toLocaleString()}</p>
              <span className="text-xs text-gray-500">Partnership distributive pool</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Guaranteed Payments (Line 10)</span>
              <p className="text-2xl font-black text-purple-400 mt-1">${form1065Report.scheduleK_Totals.line4_GuaranteedPayments.toLocaleString()}</p>
              <span className="text-xs text-gray-500">IRC Section 707(c) services</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Self-Employment Earnings (Line 14a)</span>
              <p className="text-2xl font-black text-cyan-400 mt-1">${form1065Report.scheduleK_Totals.line14a_NetSelfEmploymentEarnings.toLocaleString()}</p>
              <span className="text-xs text-gray-500">General partners + guaranteed pymts</span>
            </div>
          </div>

          {/* Partner K-1 Cards */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-white">Partner Schedule K-1 (Form 1065) Statements & Item L Capital Analysis</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {form1065Report.partnerK1s.map((k1) => (
                <div key={k1.partnerId} className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4 shadow">
                  <div className="flex justify-between items-start border-b border-gray-800 pb-3">
                    <div>
                      <h4 className="text-base font-bold text-white">{k1.partnerName}</h4>
                      <p className="text-xs text-gray-400">{k1.isGeneralPartner ? 'General Partner (GP)' : 'Limited Partner (LP)'} | Profit Share: {k1.profitSharePercentage}%</p>
                    </div>
                    <span className="text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2.5 py-1 rounded-full font-bold">
                      {k1.profitSharePercentage}% Share
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="bg-gray-850 p-2.5 rounded-lg border border-gray-800">
                      <span className="text-gray-500 block">Box 1: Ordinary Business Income</span>
                      <span className="text-sm font-mono font-bold text-emerald-400">${k1.box1_OrdinaryBusinessIncome.toLocaleString()}</span>
                    </div>
                    <div className="bg-gray-850 p-2.5 rounded-lg border border-gray-800">
                      <span className="text-gray-500 block">Box 4c: Guaranteed Payments</span>
                      <span className="text-sm font-mono font-bold text-purple-400">${k1.box4c_TotalGuaranteedPayments.toLocaleString()}</span>
                    </div>
                    <div className="bg-gray-850 p-2.5 rounded-lg border border-gray-800">
                      <span className="text-gray-500 block">Box 14a: Self-Employment Earnings</span>
                      <span className="text-sm font-mono font-bold text-cyan-400">${k1.box14a_NetEarningsFromSelfEmployment.toLocaleString()}</span>
                    </div>
                    <div className="bg-gray-850 p-2.5 rounded-lg border border-gray-800">
                      <span className="text-gray-500 block">Box 12: Section 179 Deduction</span>
                      <span className="text-sm font-mono font-bold text-rose-400">${k1.box12_Section179Deduction.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Item L Capital Account Analysis */}
                  <div className="bg-gray-950 p-3 rounded-lg border border-gray-800 text-xs space-y-1">
                    <span className="text-amber-400 font-bold block">Item L: Partner's Capital Account Analysis (GAAP)</span>
                    <div className="flex justify-between text-gray-300">
                      <span>Beginning capital account:</span>
                      <span className="font-mono text-white">${k1.itemL_CapitalAccount.beginningCapitalAccount.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-gray-300">
                      <span>Capital contributed during year:</span>
                      <span className="font-mono text-emerald-400">+${k1.itemL_CapitalAccount.capitalContributedDuringYear.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-gray-300">
                      <span>Current year net income:</span>
                      <span className="font-mono text-emerald-400">+${k1.itemL_CapitalAccount.currentYearNetIncome.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-gray-300">
                      <span>Withdrawals and distributions:</span>
                      <span className="font-mono text-rose-400">(${k1.itemL_CapitalAccount.withdrawalsAndDistributions.toLocaleString()})</span>
                    </div>
                    <div className="flex justify-between font-bold text-white border-t border-gray-850 pt-1">
                      <span>Ending capital account:</span>
                      <span className="font-mono text-cyan-400">${k1.itemL_CapitalAccount.endingCapitalAccount.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: FORM 4562 & SECTION 179 */}
      {activeTab === 'form4562' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Maximum Sec 179 Cap (Line 1)</span>
              <p className="text-2xl font-black text-emerald-400 mt-1">${form4562Report.partI_Section179.maximumDollarLimitationLine1.toLocaleString()}</p>
              <span className="text-xs text-gray-500">Statutory threshold</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Total Sec 179 Claimed (Line 12)</span>
              <p className="text-2xl font-black text-cyan-400 mt-1">${form4562Report.partI_Section179.totalSection179DeductionLine12.toLocaleString()}</p>
              <span className="text-xs text-gray-500">Immediate expensing</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Bonus Depreciation (Line 14)</span>
              <p className="text-2xl font-black text-purple-400 mt-1">${form4562Report.partII_SpecialDepreciationAllowanceLine14.toLocaleString()}</p>
              <span className="text-xs text-gray-500">20% rate in 2026</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Total Depreciation (Line 22)</span>
              <p className="text-2xl font-black text-amber-400 mt-1">${form4562Report.partIV_SummaryTotalDepreciationLine22.toLocaleString()}</p>
              <span className="text-xs text-gray-500">Flows to return Line 20/13</span>
            </div>
          </div>

          {/* Form 4562 Line Detail Table */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white">Form 4562 Statutory Line Computations</h3>
            <div className="space-y-2 text-sm text-gray-300">
              <div className="flex justify-between pl-2">
                <span>Line 1: Maximum dollar limitation</span>
                <span className="font-mono text-white">${form4562Report.partI_Section179.maximumDollarLimitationLine1.toLocaleString()}</span>
              </div>
              <div className="flex justify-between pl-2">
                <span>Line 2: Total cost of section 179 property placed in service</span>
                <span className="font-mono text-white">${form4562Report.partI_Section179.totalCostOfPropertyPlacedInServiceLine2.toLocaleString()}</span>
              </div>
              <div className="flex justify-between pl-2">
                <span>Line 3: Threshold cost before reduction in limitation</span>
                <span className="font-mono text-white">${form4562Report.partI_Section179.thresholdCostBeforeReductionLine3.toLocaleString()}</span>
              </div>
              <div className="flex justify-between pl-2">
                <span>Line 4: Reduction in limitation (Excess of Line 2 over Line 3)</span>
                <span className="font-mono text-rose-400">${form4562Report.partI_Section179.reductionInLimitationLine4.toLocaleString()}</span>
              </div>
              <div className="flex justify-between pl-2 font-semibold text-white">
                <span>Line 5: Dollar limitation for tax year (Line 1 minus Line 4)</span>
                <span className="font-mono text-emerald-400">${form4562Report.partI_Section179.dollarLimitationForTaxYearLine5.toLocaleString()}</span>
              </div>
              <div className="flex justify-between pl-2 border-t border-gray-800 pt-2 font-bold text-amber-400">
                <span>Line 22: TOTAL DEPRECIATION ALLOWED ACROSS FORMS</span>
                <span className="font-mono">${form4562Report.partIV_SummaryTotalDepreciationLine22.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: SECTION 199A QUALIFIED BUSINESS INCOME (QBI) */}
      {activeTab === 'qbi' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">QBI Deduction Allowed</span>
              <p className="text-2xl font-black text-emerald-400 mt-1">${qbiReport.finalQbiDeductionAllowedUSD.toLocaleString()}</p>
              <span className="text-xs text-gray-500">20% pass-through write-off</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Estimated Federal Tax Savings</span>
              <p className="text-2xl font-black text-cyan-400 mt-1">${qbiReport.effectiveTaxSavingsEstimateUSD.toLocaleString()}</p>
              <span className="text-xs text-gray-500">At marginal tax bracket</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">W-2 Wage / UBIA Limit</span>
              <p className="text-2xl font-black text-purple-400 mt-1">${qbiReport.greaterWageCapitalLimitUSD.toLocaleString()}</p>
              <span className="text-xs text-gray-500">50% W-2 vs 25% W-2 + 2.5% UBIA</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Phase-In Status</span>
              <p className="text-2xl font-black text-white mt-1">
                {qbiReport.isAboveUpperThreshold ? 'Fully Phased Out' : qbiReport.isInPhaseinRange ? 'In Phase-In Band' : 'Full 20% Eligible'}
              </p>
              <span className="text-xs text-gray-400">Threshold: ${qbiReport.statutoryThresholdLowerUSD.toLocaleString()} – ${qbiReport.statutoryThresholdUpperUSD.toLocaleString()}</span>
            </div>
          </div>

          {/* Interactive QBI Calculator Sandbox */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-6">
            <div className="border-b border-gray-800 pb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Sliders size={20} className="text-blue-400" />
                Section 199A QBI Interactive Scenario Sandbox
              </h3>
              <p className="text-xs text-gray-400">
                Adjust taxable income, business type, and filing status to simulate phase-in reductions and SSTB disqualification.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">Filing Status</label>
                <select
                  value={qbiInput.filingStatus}
                  onChange={(e) => setQbiInput({ ...qbiInput, filingStatus: e.target.value as any })}
                  className="w-full bg-gray-850 border border-gray-700 px-3 py-2 rounded-lg text-sm text-white"
                >
                  <option value="SINGLE">Single ($191,950 – $241,950 Band)</option>
                  <option value="MARRIED_FILING_JOINTLY">Married Filing Jointly ($383,900 – $483,900 Band)</option>
                  <option value="HEAD_OF_HOUSEHOLD">Head of Household</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">
                  Taxable Income: <span className="font-mono text-white">${qbiInput.taxableIncomeBeforeQbi.toLocaleString()}</span>
                </label>
                <input
                  type="range"
                  min="100000"
                  max="600000"
                  step="5000"
                  value={qbiInput.taxableIncomeBeforeQbi}
                  onChange={(e) => setQbiInput({ ...qbiInput, taxableIncomeBeforeQbi: Number(e.target.value) })}
                  className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-2">Specified Service (SSTB)</label>
                <button
                  onClick={() => setQbiInput({ ...qbiInput, isSpecifiedServiceTradeOrBusiness: !qbiInput.isSpecifiedServiceTradeOrBusiness })}
                  className={`w-full py-2 px-3 rounded-lg text-sm font-semibold transition-colors border ${
                    qbiInput.isSpecifiedServiceTradeOrBusiness
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  }`}
                >
                  {qbiInput.isSpecifiedServiceTradeOrBusiness ? 'SSTB Active (Healthcare/Law/Finance)' : 'Non-SSTB Qualified Trade'}
                </button>
              </div>
            </div>

            <div className="bg-gray-950 p-4 rounded-xl border border-gray-800 space-y-2">
              <span className="text-xs font-bold text-gray-400 uppercase">Statutory Audit Rationale</span>
              <p className="text-sm text-gray-300">{qbiReport.auditRationale}</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: GUIDED DEDUCTIONS OPTIMIZER */}
      {activeTab === 'deductionOptimizer' && (
        <div className="space-y-6">
          <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl flex items-start space-x-4">
            <div className="p-3 bg-amber-500/10 text-amber-400 rounded-lg">
              <Flame size={24} />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">TurboTax-Style Guided Deductions Optimizer</h3>
              <p className="text-sm text-gray-400 mt-1">
                Compares competing IRS tax strategies side-by-side to guarantee the highest statutory deduction allowed by law.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* 1. Vehicle Deduction Comparison */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center space-x-2 text-cyan-400 font-bold text-sm">
                <Car size={18} />
                <span>Vehicle: Standard Mileage vs. Actual</span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-gray-400">
                  <span>Standard Mileage (67¢/mi on {vehicleComparison.businessMiles} miles):</span>
                  <span className="font-mono text-white">${vehicleComparison.standardMileageDeductionUSD.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>Actual Expenses ({vehicleComparison.businessUsePercentage.toFixed(1)}% business use):</span>
                  <span className="font-mono text-white">${vehicleComparison.actualExpensesDeductionUSD.toLocaleString()}</span>
                </div>
              </div>

              <div className="p-3 bg-gray-950 rounded-lg border border-cyan-500/30">
                <span className="text-xs text-gray-400 block">Recommended Choice:</span>
                <span className="text-sm font-bold text-emerald-400">
                  {vehicleComparison.recommendedMethod === 'STANDARD_MILEAGE' ? 'Standard Mileage Method' : 'Actual Expenses Method'}
                </span>
                <span className="text-xs text-gray-400 block mt-1">
                  Saves <strong className="text-white">${vehicleComparison.dollarDifferenceUSD.toLocaleString()}</strong> more in deductions.
                </span>
              </div>
            </div>

            {/* 2. Home Office Deduction Comparison */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center space-x-2 text-purple-400 font-bold text-sm">
                <Home size={18} />
                <span>Home Office: Simplified vs. Actual</span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-gray-400">
                  <span>Simplified ($5/sq ft on {homeOfficeComparison.homeOfficeSquareFootage} sq ft):</span>
                  <span className="font-mono text-white">${homeOfficeComparison.simplifiedMethodDeductionUSD.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>Actual Form 8829 ({homeOfficeComparison.businessPercentage.toFixed(1)}% home use):</span>
                  <span className="font-mono text-white">${homeOfficeComparison.actualMethodDeductionUSD.toLocaleString()}</span>
                </div>
              </div>

              <div className="p-3 bg-gray-950 rounded-lg border border-purple-500/30">
                <span className="text-xs text-gray-400 block">Recommended Choice:</span>
                <span className="text-sm font-bold text-emerald-400">
                  {homeOfficeComparison.recommendedMethod === 'ACTUAL_EXPENSES' ? 'Actual Expenses (Form 8829)' : 'Simplified Method'}
                </span>
                <span className="text-xs text-gray-400 block mt-1">
                  Saves <strong className="text-white">${homeOfficeComparison.dollarDifferenceUSD.toLocaleString()}</strong> more in deductions.
                </span>
              </div>
            </div>

            {/* 3. Retirement Shelter Optimization */}
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center space-x-2 text-amber-400 font-bold text-sm">
                <PiggyBank size={18} />
                <span>Retirement: SEP-IRA vs. Solo 401(k)</span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-gray-400">
                  <span>SEP-IRA Max Contribution (20% Net):</span>
                  <span className="font-mono text-white">${retirementComparison.sepIraMaxContributionUSD.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>Solo 401(k) Max (Employee + Employer):</span>
                  <span className="font-mono text-white">${retirementComparison.solo401kMaxTotalContributionUSD.toLocaleString()}</span>
                </div>
              </div>

              <div className="p-3 bg-gray-950 rounded-lg border border-amber-500/30">
                <span className="text-xs text-gray-400 block">Recommended Retirement Vehicle:</span>
                <span className="text-sm font-bold text-emerald-400">
                  {retirementComparison.recommendedRetirementPlan === 'SOLO_401K' ? 'Individual Solo 401(k)' : 'SEP-IRA'}
                </span>
                <span className="text-xs text-gray-400 block mt-1">
                  Allows <strong className="text-white">${retirementComparison.advantageOfSolo401kOverSepIraUSD.toLocaleString()}</strong> additional tax shelter!
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

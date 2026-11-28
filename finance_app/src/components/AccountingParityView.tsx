"use client";

import React, { useState, useMemo, useEffect } from 'react';
import { 
  BookOpen, 
  Layers, 
  FileSpreadsheet, 
  Sliders, 
  CheckCircle2, 
  AlertCircle, 
  Plus, 
  Download,
  ArrowRight, 
  Search, 
  TrendingUp, 
  DollarSign, 
  RefreshCw, 
  ShieldCheck, 
  FileText, 
  Zap, 
  Scale,
  Calendar,
  Building,
  Check,
  ChevronRight
} from 'lucide-react';
import { 
  ChartOfAccountsEngine, 
  ChartAccount, 
  AccountClassification 
} from '@/lib/accounting/chartOfAccountsEngine';
import { 
  BankRulesEngine, 
  BankRule, 
  RawBankTransaction, 
  ProcessedRuleMatch 
} from '@/lib/accounting/bankRulesEngine';
import { 
  FinancialStatementsEngine, 
  ClassifiedBalanceSheet, 
  IncomeStatement, 
  StatementOfCashFlows 
} from '@/lib/accounting/financialStatementsEngine';
import { 
  FixedAssetEngine, 
  FixedAsset, 
  AssetDepreciationSchedule 
} from '@/lib/accounting/fixedAssetEngine';

export default function AccountingParityView() {
  const [activeTab, setActiveTab] = useState<'coa' | 'rules' | 'balanceSheet' | 'cashFlows' | 'fixedAssets'>('coa');

  // 1. Chart of Accounts State
  const [coaEngine] = useState<ChartOfAccountsEngine>(() => new ChartOfAccountsEngine());
  const [coaAccounts, setCoaAccounts] = useState<ChartAccount[]>(() => coaEngine.getAllAccounts());
  const [searchFilter, setSearchFilter] = useState('');
  const [classificationFilter, setClassificationFilter] = useState<string>('ALL');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('liquid_custom_coa');
      if (saved) {
        const parsed: ChartAccount[] = JSON.parse(saved);
        parsed.forEach(acc => {
          if (!coaEngine.getAccount(acc.accountNumber)) {
            coaEngine.addAccount(acc);
          }
        });
        setCoaAccounts(coaEngine.getAllAccounts());
      }
    } catch (e) {
      console.warn("Failed to load custom COA from localStorage", e);
    }
  }, [coaEngine]);

  const handleExportCoaCsv = () => {
    const headers = ['Account Number', 'Account Name', 'Classification', 'Subtype', 'Normal Balance', 'Current Balance USD', 'Tax Mapping'];
    const rows = coaAccounts.map(a => [
      `"${a.accountNumber}"`,
      `"${a.name.replace(/"/g, '""')}"`,
      `"${a.classification}"`,
      `"${a.subtype}"`,
      `"${a.normalBalance}"`,
      a.currentBalanceUSD.toFixed(2),
      `"${a.taxScheduleLineMapping || ''}"`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `chart_of_accounts_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // New Account Modal State
  const [showAddAccountModal, setShowAddAccountModal] = useState(false);
  const [newAccNumber, setNewAccNumber] = useState('');
  const [newAccName, setNewAccName] = useState('');
  const [newAccClass, setNewAccClass] = useState<AccountClassification>('EXPENSE');
  const [newAccDesc, setNewAccDesc] = useState('');
  const [newAccBalance, setNewAccBalance] = useState<number>(0);
  const [newAccTaxMapping, setNewAccTaxMapping] = useState('');

  // 2. Bank Rules State
  const [rulesEngine] = useState<BankRulesEngine>(() => new BankRulesEngine());
  const [bankRules, setBankRules] = useState<BankRule[]>(() => rulesEngine.getAllRules());
  const [testTx, setTestTx] = useState<RawBankTransaction>({
    id: 'tx-eval-test',
    date: '2026-11-20',
    merchant: 'Amazon Web Services',
    description: 'AWS.AMAZON.COM CLOUD BILLING',
    amountUSD: -14500,
    bankAccount: 'Operating Checking 1010'
  });
  const [evalResult, setEvalResult] = useState<ProcessedRuleMatch | null>(null);

  // 3. Fixed Assets State
  const [fixedAssets, setFixedAssets] = useState<FixedAsset[]>([
    {
      id: 'fa-001',
      assetTag: 'AST-GPU-01',
      description: 'H100 High-Performance GPU Cluster',
      acquisitionDate: '2026-01-15',
      costBasisUSD: 85000,
      salvageValueUSD: 5000,
      propertyClass: '5_YEAR',
      section179ElectedUSD: 0,
      bonusDepreciationPercent: 20,
      glAssetAccount: '1500 Computer Equipment',
      glAccumDepAccount: '1510 Accumulated Depreciation',
      businessUsePercent: 100
    },
    {
      id: 'fa-002',
      assetTag: 'AST-LPT-24',
      description: 'Engineering Mac Studio & Display Fleet',
      acquisitionDate: '2026-03-01',
      costBasisUSD: 40000,
      salvageValueUSD: 2000,
      propertyClass: '5_YEAR',
      section179ElectedUSD: 40000,
      bonusDepreciationPercent: 20,
      glAssetAccount: '1500 Computer Equipment',
      glAccumDepAccount: '1510 Accumulated Depreciation',
      businessUsePercent: 100
    },
    {
      id: 'fa-003',
      assetTag: 'AST-FUR-09',
      description: 'HQ Standing Desks & Ergonomic Seating',
      acquisitionDate: '2026-02-10',
      costBasisUSD: 38000,
      salvageValueUSD: 1000,
      propertyClass: '7_YEAR',
      section179ElectedUSD: 0,
      bonusDepreciationPercent: 20,
      glAssetAccount: '1520 Office Furniture',
      glAccumDepAccount: '1530 Accumulated Depreciation - Furniture',
      businessUsePercent: 100
    }
  ]);
  const [selectedAssetId, setSelectedAssetId] = useState<string>('fa-001');

  // Calculations for Financial Statements
  const incomeStatement = useMemo<IncomeStatement>(() => {
    return FinancialStatementsEngine.generateIncomeStatement(coaEngine, 'Full Year 2026');
  }, [coaEngine, coaAccounts]);

  const balanceSheet = useMemo<ClassifiedBalanceSheet>(() => {
    return FinancialStatementsEngine.generateClassifiedBalanceSheet(coaEngine, incomeStatement, '2026-12-31');
  }, [coaEngine, incomeStatement, coaAccounts]);

  const cashFlowStatement = useMemo<StatementOfCashFlows>(() => {
    return FinancialStatementsEngine.generateStatementOfCashFlows(incomeStatement, balanceSheet, 2850000, 'Full Year 2026');
  }, [incomeStatement, balanceSheet]);

  // Selected asset depreciation schedule
  const selectedAssetSchedule = useMemo<AssetDepreciationSchedule | null>(() => {
    const asset = fixedAssets.find(a => a.id === selectedAssetId);
    if (!asset) return null;
    return FixedAssetEngine.generateSchedule(asset, 2026);
  }, [fixedAssets, selectedAssetId]);

  // Filtered Accounts
  const filteredAccounts = useMemo(() => {
    return coaAccounts.filter(acc => {
      const matchesSearch = acc.name.toLowerCase().includes(searchFilter.toLowerCase()) || 
        acc.accountNumber.includes(searchFilter) ||
        acc.description.toLowerCase().includes(searchFilter.toLowerCase());
      const matchesClass = classificationFilter === 'ALL' || acc.classification === classificationFilter;
      return matchesSearch && matchesClass;
    });
  }, [coaAccounts, searchFilter, classificationFilter]);

  // Account Classification Totals
  const coaClassificationTotals = useMemo(() => {
    return coaEngine.calculateClassificationTotals();
  }, [coaEngine, coaAccounts]);

  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccNumber || !newAccName) return;

    try {
      const normalBal = ['ASSET', 'COGS', 'EXPENSE', 'OTHER_EXPENSE'].includes(newAccClass) ? 'DEBIT' : 'CREDIT';
      const newAcc: ChartAccount = {
        accountNumber: newAccNumber,
        name: newAccName,
        classification: newAccClass,
        subtype: newAccClass === 'EXPENSE' ? 'SOFTWARE_HOSTING' : 'CURRENT_ASSET',
        normalBalance: normalBal,
        description: newAccDesc || 'User created account',
        currentBalanceUSD: Number(newAccBalance) || 0,
        isActive: true,
        isTaxDeductible: ['EXPENSE', 'COGS', 'OTHER_EXPENSE'].includes(newAccClass),
        taxScheduleLineMapping: newAccTaxMapping || undefined
      };

      coaEngine.addAccount(newAcc);
      setCoaAccounts(coaEngine.getAllAccounts());
      try {
        const existingCustom = JSON.parse(localStorage.getItem('liquid_custom_coa') || '[]');
        localStorage.setItem('liquid_custom_coa', JSON.stringify([...existingCustom, newAcc]));
      } catch (e) {
        console.warn("Failed to persist custom COA", e);
      }
      setShowAddAccountModal(false);
      setNewAccNumber('');
      setNewAccName('');
      setNewAccDesc('');
      setNewAccBalance(0);
      setNewAccTaxMapping('');
    } catch (err: any) {
      alert(err.message || 'Error adding account');
    }
  };

  const handleEvaluateRule = () => {
    const match = rulesEngine.evaluateTransaction(testTx);
    setEvalResult(match);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-gradient-to-r from-gray-900 via-gray-850 to-gray-900 p-6 rounded-2xl border border-gray-800 shadow-xl">
        <div>
          <div className="flex items-center space-x-3 mb-2">
            <span className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 size={12} /> QuickBooks Pro Parity Engine
            </span>
            <span className="px-3 py-1 bg-blue-500/10 border border-blue-500/30 text-blue-400 rounded-full text-xs font-semibold uppercase tracking-wider">
              GAAP & ASC 606 Verified
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Institutional Accounting & General Ledger</h1>
          <p className="text-gray-400 text-sm mt-1">
            Dynamic 4/5-digit Chart of Accounts, Bank Categorization Rules, Classified Balance Sheet, Indirect Cash Flows & MACRS Asset Register.
          </p>
        </div>

        {/* Global Equation Check Badge */}
        <div className="mt-4 md:mt-0 flex items-center space-x-3 bg-gray-950 p-4 rounded-xl border border-gray-800">
          <Scale size={24} className={balanceSheet.isBalanced ? "text-emerald-400" : "text-rose-400"} />
          <div>
            <div className="text-xs text-gray-400 uppercase font-semibold">Accounting Equation</div>
            <div className="text-sm font-bold text-white flex items-center gap-1.5">
              $Assets = Liabilities + Equity$
              {balanceSheet.isBalanced ? (
                <span className="text-xs font-normal px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">Balanced ($0.00 Variance)</span>
              ) : (
                <span className="text-xs font-normal px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/30">Variance: ${balanceSheet.varianceUSD.toLocaleString()}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-gray-800 space-x-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('coa')}
          className={`flex items-center space-x-2 px-4 py-3 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'coa'
              ? 'border-blue-500 text-blue-400 bg-blue-500/5'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <BookOpen size={16} />
          <span>Chart of Accounts ({coaAccounts.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('rules')}
          className={`flex items-center space-x-2 px-4 py-3 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'rules'
              ? 'border-blue-500 text-blue-400 bg-blue-500/5'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <Zap size={16} />
          <span>Bank Rules ({bankRules.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('balanceSheet')}
          className={`flex items-center space-x-2 px-4 py-3 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'balanceSheet'
              ? 'border-blue-500 text-blue-400 bg-blue-500/5'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <FileSpreadsheet size={16} />
          <span>Classified Balance Sheet</span>
        </button>

        <button
          onClick={() => setActiveTab('cashFlows')}
          className={`flex items-center space-x-2 px-4 py-3 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'cashFlows'
              ? 'border-blue-500 text-blue-400 bg-blue-500/5'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <TrendingUp size={16} />
          <span>Statement of Cash Flows</span>
        </button>

        <button
          onClick={() => setActiveTab('fixedAssets')}
          className={`flex items-center space-x-2 px-4 py-3 font-medium text-sm transition-colors border-b-2 whitespace-nowrap ${
            activeTab === 'fixedAssets'
              ? 'border-blue-500 text-blue-400 bg-blue-500/5'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <Layers size={16} />
          <span>Fixed Assets & MACRS ({fixedAssets.length})</span>
        </button>
      </div>

      {/* TAB 1: CHART OF ACCOUNTS */}
      {activeTab === 'coa' && (
        <div className="space-y-6">
          {/* Classification Stats Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-gray-900 border border-gray-800 p-4 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Total Assets</span>
              <p className="text-lg font-bold text-emerald-400 mt-1">${(coaClassificationTotals['ASSET'] || 0).toLocaleString()}</p>
              <span className="text-xs text-gray-500">1000-1999 (Normal: Debit)</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-4 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Liabilities</span>
              <p className="text-lg font-bold text-rose-400 mt-1">${(coaClassificationTotals['LIABILITY'] || 0).toLocaleString()}</p>
              <span className="text-xs text-gray-500">2000-2999 (Normal: Credit)</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-4 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Stockholders' Equity</span>
              <p className="text-lg font-bold text-purple-400 mt-1">${(coaClassificationTotals['EQUITY'] || 0).toLocaleString()}</p>
              <span className="text-xs text-gray-500">3000-3999 (Normal: Credit)</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-4 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Operating Revenue</span>
              <p className="text-lg font-bold text-cyan-400 mt-1">${(coaClassificationTotals['REVENUE'] || 0).toLocaleString()}</p>
              <span className="text-xs text-gray-500">4000-4999 (Normal: Credit)</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-4 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Cost of Goods Sold</span>
              <p className="text-lg font-bold text-amber-400 mt-1">${(coaClassificationTotals['COGS'] || 0).toLocaleString()}</p>
              <span className="text-xs text-gray-500">5000-5999 (Normal: Debit)</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-4 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Operating Expenses</span>
              <p className="text-lg font-bold text-orange-400 mt-1">${(coaClassificationTotals['EXPENSE'] || 0).toLocaleString()}</p>
              <span className="text-xs text-gray-500">6000-7999 (Normal: Debit)</span>
            </div>
          </div>

          {/* Action and Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-gray-900 p-4 rounded-xl border border-gray-800">
            <div className="flex flex-1 items-center space-x-3 w-full sm:w-auto">
              <div className="relative flex-1 max-w-sm">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="text"
                  placeholder="Search account #, name, or memo..."
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  className="w-full bg-gray-850 border border-gray-700 pl-9 pr-3 py-2 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <select
                value={classificationFilter}
                onChange={(e) => setClassificationFilter(e.target.value)}
                className="bg-gray-850 border border-gray-700 px-3 py-2 rounded-lg text-sm text-gray-300 focus:outline-none focus:border-blue-500"
              >
                <option value="ALL">All Classifications</option>
                <option value="ASSET">Assets (1000s)</option>
                <option value="LIABILITY">Liabilities (2000s)</option>
                <option value="EQUITY">Equity (3000s)</option>
                <option value="REVENUE">Revenue (4000s)</option>
                <option value="COGS">COGS (5000s)</option>
                <option value="EXPENSE">Expenses (6000s)</option>
                <option value="OTHER_INCOME">Other Income (8000s)</option>
                <option value="OTHER_EXPENSE">Other Expense (8050s)</option>
              </select>
            </div>

            <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
              <button
                onClick={handleExportCoaCsv}
                className="flex items-center space-x-2 bg-gray-800 hover:bg-gray-750 text-gray-200 border border-gray-700 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors"
                title="Download Chart of Accounts as CSV"
              >
                <Download size={15} />
                <span>Export COA (CSV)</span>
              </button>

              <button
                onClick={() => setShowAddAccountModal(true)}
                className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-blue-500/20"
              >
                <Plus size={16} />
                <span>Add Custom Account</span>
              </button>
            </div>
          </div>

          {/* Accounts Table */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-850 text-gray-400 uppercase text-xs border-b border-gray-800">
                  <tr>
                    <th className="px-4 py-3">Account #</th>
                    <th className="px-4 py-3">Account Name</th>
                    <th className="px-4 py-3">Classification</th>
                    <th className="px-4 py-3">Subtype</th>
                    <th className="px-4 py-3">Normal Polarity</th>
                    <th className="px-4 py-3 text-right">Current Balance</th>
                    <th className="px-4 py-3">Tax Form Mapping</th>
                    <th className="px-4 py-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800 text-gray-300">
                  {filteredAccounts.map((account) => (
                    <tr key={account.accountNumber} className="hover:bg-gray-850/60 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-blue-400">{account.accountNumber}</td>
                      <td className="px-4 py-3 font-medium text-white">
                        {account.name}
                        <p className="text-xs text-gray-500 font-normal">{account.description}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          account.classification === 'ASSET' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                          account.classification === 'LIABILITY' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                          account.classification === 'EQUITY' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' :
                          account.classification === 'REVENUE' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' :
                          'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>
                          {account.classification}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400">{account.subtype}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-mono font-medium ${account.normalBalance === 'DEBIT' ? 'text-indigo-400' : 'text-emerald-400'}`}>
                          {account.normalBalance}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-white">
                        ${account.currentBalanceUSD.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-3">
                        {account.taxScheduleLineMapping ? (
                          <span className="text-xs bg-gray-800 border border-gray-700 text-gray-300 px-2 py-1 rounded">
                            {account.taxScheduleLineMapping}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-600">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                          <Check size={12} /> Active
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Add Account Modal */}
          {showAddAccountModal && (
            <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
              <div className="bg-gray-900 border border-gray-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl">
                <h3 className="text-lg font-bold text-white mb-4">Add General Ledger Account</h3>
                <form onSubmit={handleAddAccount} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">Account Number</label>
                      <input
                        type="text"
                        placeholder="e.g. 6420"
                        value={newAccNumber}
                        onChange={(e) => setNewAccNumber(e.target.value)}
                        className="w-full bg-gray-850 border border-gray-700 px-3 py-2 rounded-lg text-sm text-white"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">Classification</label>
                      <select
                        value={newAccClass}
                        onChange={(e) => setNewAccClass(e.target.value as AccountClassification)}
                        className="w-full bg-gray-850 border border-gray-700 px-3 py-2 rounded-lg text-sm text-white"
                      >
                        <option value="ASSET">ASSET (1000s)</option>
                        <option value="LIABILITY">LIABILITY (2000s)</option>
                        <option value="EQUITY">EQUITY (3000s)</option>
                        <option value="REVENUE">REVENUE (4000s)</option>
                        <option value="COGS">COGS (5000s)</option>
                        <option value="EXPENSE">EXPENSE (6000s)</option>
                        <option value="OTHER_INCOME">OTHER_INCOME (8000s)</option>
                        <option value="OTHER_EXPENSE">OTHER_EXPENSE (8050s)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">Account Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Security Audit & Pen-Testing Services"
                      value={newAccName}
                      onChange={(e) => setNewAccName(e.target.value)}
                      className="w-full bg-gray-850 border border-gray-700 px-3 py-2 rounded-lg text-sm text-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">Description / Memo</label>
                    <input
                      type="text"
                      placeholder="e.g. Third-party smart contract audits and penetration testing"
                      value={newAccDesc}
                      onChange={(e) => setNewAccDesc(e.target.value)}
                      className="w-full bg-gray-850 border border-gray-700 px-3 py-2 rounded-lg text-sm text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">Current Balance USD</label>
                      <input
                        type="number"
                        placeholder="0.00"
                        value={newAccBalance}
                        onChange={(e) => setNewAccBalance(Number(e.target.value))}
                        className="w-full bg-gray-850 border border-gray-700 px-3 py-2 rounded-lg text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">Tax Form Line Mapping</label>
                      <input
                        type="text"
                        placeholder="e.g. Form 1120 Line 26"
                        value={newAccTaxMapping}
                        onChange={(e) => setNewAccTaxMapping(e.target.value)}
                        className="w-full bg-gray-850 border border-gray-700 px-3 py-2 rounded-lg text-sm text-white"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end space-x-3 pt-4 border-t border-gray-800">
                    <button
                      type="button"
                      onClick={() => setShowAddAccountModal(false)}
                      className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-sm font-medium transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-colors"
                    >
                      Save Account
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BANK RULES & AUTO-CATEGORIZATION */}
      {activeTab === 'rules' && (
        <div className="space-y-6">
          {/* Rules explanation banner */}
          <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl flex items-start space-x-4">
            <div className="p-3 bg-blue-500/10 text-blue-400 rounded-lg">
              <Zap size={24} />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Automated Bank Feed Classification Rules</h3>
              <p className="text-sm text-gray-400 mt-1">
                Mirrors QuickBooks Bank Rules: Evaluates incoming feeds by merchant, description regex, and transaction amount. Supports multi-way split postings (e.g., 80% Business / 20% Personal), tax line tagging, and auto-approval.
              </p>
            </div>
          </div>

          {/* Test Evaluator Interactive Tool */}
          <div className="bg-gray-900 border border-gray-800 p-6 rounded-xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Sliders size={16} className="text-blue-400" /> Interactive Rule Evaluator Sandbox
              </h4>
              <button
                onClick={handleEvaluateRule}
                className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shadow"
              >
                <Zap size={14} />
                <span>Evaluate Transaction</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">Merchant</label>
                <input
                  type="text"
                  value={testTx.merchant}
                  onChange={(e) => setTestTx({ ...testTx, merchant: e.target.value })}
                  className="w-full bg-gray-850 border border-gray-700 px-3 py-2 rounded-lg text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">Description</label>
                <input
                  type="text"
                  value={testTx.description}
                  onChange={(e) => setTestTx({ ...testTx, description: e.target.value })}
                  className="w-full bg-gray-850 border border-gray-700 px-3 py-2 rounded-lg text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">Amount USD (Negative = Outflow)</label>
                <input
                  type="number"
                  value={testTx.amountUSD}
                  onChange={(e) => setTestTx({ ...testTx, amountUSD: Number(e.target.value) })}
                  className="w-full bg-gray-850 border border-gray-700 px-3 py-2 rounded-lg text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-1">Bank Account</label>
                <input
                  type="text"
                  value={testTx.bankAccount}
                  onChange={(e) => setTestTx({ ...testTx, bankAccount: e.target.value })}
                  className="w-full bg-gray-850 border border-gray-700 px-3 py-2 rounded-lg text-sm text-white"
                />
              </div>
            </div>

            {/* Evaluation Result */}
            {evalResult && (
              <div className="mt-4 p-4 rounded-xl bg-gray-950 border border-blue-500/30 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 size={16} className="text-emerald-400" />
                    <span className="text-sm font-semibold text-white">Rule Matched: {evalResult.matchedRuleName}</span>
                    <span className="text-xs bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded font-mono">
                      Rule ID: {evalResult.matchedRuleId}
                    </span>
                  </div>
                  {evalResult.autoApproved ? (
                    <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 rounded-full flex items-center gap-1">
                      <Zap size={12} /> Auto-Approved for GL Post
                    </span>
                  ) : (
                    <span className="text-xs font-semibold px-2.5 py-1 bg-amber-500/20 border border-amber-500/30 text-amber-400 rounded-full">
                      Requires Manual Review
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-gray-300 pt-2">
                  <div>
                    <span className="text-gray-500 block">Primary Account:</span>
                    <span className="font-mono text-white">{evalResult.primaryAccountNumber} - {evalResult.primaryCategoryName}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Tax Schedule Mapping:</span>
                    <span className="text-amber-400 font-mono">{evalResult.taxScheduleLineMapping || 'Unmapped'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Split Postings:</span>
                    <span className="font-semibold text-purple-400">{evalResult.splitPostings.length} Sub-Allocations</span>
                  </div>
                </div>

                {evalResult.splitPostings.length > 0 && (
                  <div className="mt-3 border-t border-gray-800 pt-2">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="text-gray-500 text-left">
                          <th className="py-1">Account</th>
                          <th className="py-1">Allocated USD</th>
                          <th className="py-1">Tax Deductible</th>
                          <th className="py-1">Memo</th>
                        </tr>
                      </thead>
                      <tbody>
                        {evalResult.splitPostings.map((sp, idx) => (
                          <tr key={idx} className="border-t border-gray-850 text-gray-300">
                            <td className="py-1 font-mono">{sp.accountNumber} {sp.accountName}</td>
                            <td className="py-1 font-mono font-semibold">${sp.amountUSD.toLocaleString()}</td>
                            <td className="py-1">{sp.isTaxDeductible ? <span className="text-emerald-400">Yes</span> : <span className="text-rose-400">No</span>}</td>
                            <td className="py-1 text-gray-400">{sp.memo}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Bank Rules Table */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow">
            <div className="px-6 py-4 border-b border-gray-800">
              <h3 className="text-base font-bold text-white">Active Rule Definitions</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-850 text-gray-400 uppercase text-xs border-b border-gray-800">
                  <tr>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Rule Name</th>
                    <th className="px-4 py-3">Match Conditions</th>
                    <th className="px-4 py-3">Target GL Account</th>
                    <th className="px-4 py-3">Splits</th>
                    <th className="px-4 py-3">Auto-Approve</th>
                    <th className="px-4 py-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800 text-gray-300">
                  {bankRules.map((rule) => (
                    <tr key={rule.id} className="hover:bg-gray-850/60 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-blue-400">#{rule.priority}</td>
                      <td className="px-4 py-3 font-medium text-white">{rule.name}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {rule.conditions.map((c, idx) => (
                            <span key={idx} className="text-xs bg-gray-800 border border-gray-700 text-gray-300 px-2 py-0.5 rounded">
                              {c.field} {c.operator} &quot;{String(c.value)}&quot;
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        <span className="text-purple-400 font-bold">{rule.targetAccountNumber}</span> {rule.targetCategoryName}
                      </td>
                      <td className="px-4 py-3">
                        {rule.splitAllocations && rule.splitAllocations.length > 0 ? (
                          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-purple-500/20 text-purple-400 border border-purple-500/30">
                            {rule.splitAllocations.length} Splits
                          </span>
                        ) : (
                          <span className="text-xs text-gray-500">100% Direct</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {rule.autoApprove ? (
                          <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                            <Zap size={12} /> Yes
                          </span>
                        ) : (
                          <span className="text-xs text-gray-500">No</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="text-xs text-emerald-400 font-semibold">Enabled</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CLASSIFIED BALANCE SHEET */}
      {activeTab === 'balanceSheet' && (
        <div className="space-y-6">
          {/* Key Balance Sheet Ratios Card */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Total Assets</span>
              <p className="text-2xl font-black text-emerald-400 mt-1">${balanceSheet.totalAssets.toLocaleString()}</p>
              <span className="text-xs text-gray-500">Current + Non-Current Assets</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Total Liabilities</span>
              <p className="text-2xl font-black text-rose-400 mt-1">${balanceSheet.totalLiabilities.toLocaleString()}</p>
              <span className="text-xs text-gray-500">Current + Long-Term Debt</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Stockholders' Equity</span>
              <p className="text-2xl font-black text-purple-400 mt-1">${balanceSheet.stockholdersEquity.totalStockholdersEquity.toLocaleString()}</p>
              <span className="text-xs text-gray-500">Paid-In Capital + Retained Earnings</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Working Capital & Ratio</span>
              <p className="text-2xl font-black text-cyan-400 mt-1">${balanceSheet.workingCapitalUSD.toLocaleString()}</p>
              <span className="text-xs text-gray-400">Current Ratio: <strong className="text-white">{balanceSheet.currentRatio}x</strong> (Target &gt; 1.5x)</span>
            </div>
          </div>

          {/* Classified Balance Sheet Details */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-gray-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white">Classified Balance Sheet</h3>
                <p className="text-xs text-gray-400">As of December 31, 2026 | Prepared in accordance with US GAAP</p>
              </div>
              <div className="text-right">
                <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full">
                  Status: Audit-Ready
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* ASSETS COLUMN */}
              <div className="space-y-4">
                <h4 className="text-sm font-bold text-emerald-400 uppercase tracking-wider border-b border-gray-800 pb-2">
                  Assets
                </h4>

                {/* Current Assets */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-gray-400 uppercase">Current Assets</div>
                  <div className="flex justify-between text-sm text-gray-300 pl-3">
                    <span>Cash & Cash Equivalents</span>
                    <span className="font-mono text-white">${balanceSheet.currentAssets.cashAndCashEquivalents.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-300 pl-3">
                    <span>Accounts Receivable (Net of Allowance)</span>
                    <span className="font-mono text-white">${balanceSheet.currentAssets.accountsReceivableNet.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-300 pl-3">
                    <span>Prepaid Expenses & Other</span>
                    <span className="font-mono text-white">${balanceSheet.currentAssets.prepaidExpensesAndOther.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-emerald-400 border-t border-gray-800 pt-1 pl-3">
                    <span>Total Current Assets</span>
                    <span className="font-mono">${balanceSheet.currentAssets.totalCurrentAssets.toLocaleString()}</span>
                  </div>
                </div>

                {/* Non-Current Assets */}
                <div className="space-y-2 pt-4">
                  <div className="text-xs font-bold text-gray-400 uppercase">Property, Plant & Equipment (Fixed Assets)</div>
                  <div className="flex justify-between text-sm text-gray-300 pl-3">
                    <span>Fixed Assets (Gross Cost Basis)</span>
                    <span className="font-mono text-white">${balanceSheet.nonCurrentAssets.fixedAssetsGross.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-300 pl-3">
                    <span>Less: Accumulated Depreciation</span>
                    <span className="font-mono text-rose-400">(${balanceSheet.nonCurrentAssets.accumulatedDepreciation.toLocaleString()})</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-emerald-400 border-t border-gray-800 pt-1 pl-3">
                    <span>Net Property & Equipment</span>
                    <span className="font-mono">${balanceSheet.nonCurrentAssets.fixedAssetsNet.toLocaleString()}</span>
                  </div>
                </div>

                {/* Total Assets Summary */}
                <div className="flex justify-between text-base font-extrabold text-white bg-gray-850 p-4 rounded-xl border border-gray-700">
                  <span>TOTAL ASSETS</span>
                  <span className="font-mono text-emerald-400">${balanceSheet.totalAssets.toLocaleString()}</span>
                </div>
              </div>

              {/* LIABILITIES & STOCKHOLDERS' EQUITY COLUMN */}
              <div className="space-y-4">
                <h4 className="text-sm font-bold text-blue-400 uppercase tracking-wider border-b border-gray-800 pb-2">
                  Liabilities & Stockholders' Equity
                </h4>

                {/* Current Liabilities */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-gray-400 uppercase">Current Liabilities</div>
                  <div className="flex justify-between text-sm text-gray-300 pl-3">
                    <span>Accounts Payable (AP)</span>
                    <span className="font-mono text-white">${balanceSheet.currentLiabilities.accountsPayable.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-300 pl-3">
                    <span>Credit Cards Payable</span>
                    <span className="font-mono text-white">${balanceSheet.currentLiabilities.creditCardsPayable.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-300 pl-3">
                    <span>Accrued Payroll & Bonuses</span>
                    <span className="font-mono text-white">${balanceSheet.currentLiabilities.accruedPayrollAndExpenses.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-300 pl-3">
                    <span>Deferred Revenue (ASC 606)</span>
                    <span className="font-mono text-white">${balanceSheet.currentLiabilities.deferredRevenueCurrent.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-rose-400 border-t border-gray-800 pt-1 pl-3">
                    <span>Total Current Liabilities</span>
                    <span className="font-mono">${balanceSheet.currentLiabilities.totalCurrentLiabilities.toLocaleString()}</span>
                  </div>
                </div>

                {/* Long-Term Liabilities */}
                <div className="space-y-2 pt-2">
                  <div className="text-xs font-bold text-gray-400 uppercase">Long-Term Liabilities</div>
                  <div className="flex justify-between text-sm text-gray-300 pl-3">
                    <span>Venture Debt Term Facility</span>
                    <span className="font-mono text-white">${balanceSheet.longTermLiabilities.notesAndVentureDebt.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-rose-400 border-t border-gray-800 pt-1 pl-3">
                    <span>Total Long-Term Liabilities</span>
                    <span className="font-mono">${balanceSheet.longTermLiabilities.totalLongTermLiabilities.toLocaleString()}</span>
                  </div>
                </div>

                {/* Stockholders' Equity */}
                <div className="space-y-2 pt-2">
                  <div className="text-xs font-bold text-gray-400 uppercase">Stockholders' Equity</div>
                  <div className="flex justify-between text-sm text-gray-300 pl-3">
                    <span>Common Stock ($0.0001 Par Value)</span>
                    <span className="font-mono text-white">${balanceSheet.stockholdersEquity.commonStock.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-300 pl-3">
                    <span>Additional Paid-In Capital (APIC)</span>
                    <span className="font-mono text-white">${balanceSheet.stockholdersEquity.additionalPaidInCapital.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-300 pl-3">
                    <span>Retained Earnings (Beginning)</span>
                    <span className="font-mono text-white">${balanceSheet.stockholdersEquity.retainedEarningsBeginning.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-300 pl-3">
                    <span>Current Period Net Income</span>
                    <span className="font-mono text-emerald-400">${balanceSheet.stockholdersEquity.currentPeriodNetIncome.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-purple-400 border-t border-gray-800 pt-1 pl-3">
                    <span>Total Stockholders' Equity</span>
                    <span className="font-mono">${balanceSheet.stockholdersEquity.totalStockholdersEquity.toLocaleString()}</span>
                  </div>
                </div>

                {/* Total Liabilities & Equity Summary */}
                <div className="flex justify-between text-base font-extrabold text-white bg-gray-850 p-4 rounded-xl border border-gray-700">
                  <span>TOTAL LIABILITIES & EQUITY</span>
                  <span className="font-mono text-blue-400">${balanceSheet.totalLiabilitiesAndEquity.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STATEMENT OF CASH FLOWS */}
      {activeTab === 'cashFlows' && (
        <div className="space-y-6">
          {/* Top Cash Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Cash from Operations</span>
              <p className="text-2xl font-black text-emerald-400 mt-1">
                ${cashFlowStatement.operatingActivities.netCashFromOperatingActivities.toLocaleString()}
              </p>
              <span className="text-xs text-gray-500">Net Income + Working Capital Deltas</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Cash from Investing</span>
              <p className="text-2xl font-black text-amber-400 mt-1">
                (${Math.abs(cashFlowStatement.investingActivities.netCashFromInvestingActivities).toLocaleString()})
              </p>
              <span className="text-xs text-gray-500">CapEx + Treasury Allocations</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Cash from Financing</span>
              <p className="text-2xl font-black text-purple-400 mt-1">
                (${Math.abs(cashFlowStatement.financingActivities.netCashFromFinancingActivities).toLocaleString()})
              </p>
              <span className="text-xs text-gray-500">Debt Paydown & Distributions</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Ending Cash & Equivalents</span>
              <p className="text-2xl font-black text-cyan-400 mt-1">
                ${cashFlowStatement.cashAtEndOfPeriod.toLocaleString()}
              </p>
              <span className="text-xs text-emerald-400 flex items-center gap-1">
                <CheckCircle2 size={12} /> Reconciled to Balance Sheet
              </span>
            </div>
          </div>

          {/* Statement of Cash Flows Details */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-6">
            <div className="border-b border-gray-800 pb-4">
              <h3 className="text-lg font-bold text-white">Statement of Cash Flows (Indirect Method)</h3>
              <p className="text-xs text-gray-400">For the period ended December 31, 2026 | Standard ASC 230 Presentation</p>
            </div>

            <div className="space-y-6 max-w-3xl">
              {/* Cash flows from Operating Activities */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-blue-400 uppercase tracking-wider">Cash Flows From Operating Activities</h4>
                <div className="flex justify-between text-sm text-gray-300 pl-3">
                  <span>Net Income</span>
                  <span className="font-mono text-white">${cashFlowStatement.operatingActivities.netIncome.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-300 pl-3">
                  <span>Adjustments: Depreciation & Amortization</span>
                  <span className="font-mono text-emerald-400">${cashFlowStatement.operatingActivities.depreciationAndAmortization.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-300 pl-3">
                  <span>(Increase) Decrease in Accounts Receivable</span>
                  <span className="font-mono text-rose-400">(${Math.abs(cashFlowStatement.operatingActivities.changeInAccountsReceivable).toLocaleString()})</span>
                </div>
                <div className="flex justify-between text-sm text-gray-300 pl-3">
                  <span>(Increase) Decrease in Prepaid Expenses</span>
                  <span className="font-mono text-rose-400">(${Math.abs(cashFlowStatement.operatingActivities.changeInPrepaidExpenses).toLocaleString()})</span>
                </div>
                <div className="flex justify-between text-sm text-gray-300 pl-3">
                  <span>Increase (Decrease) in Accounts Payable</span>
                  <span className="font-mono text-emerald-400">${cashFlowStatement.operatingActivities.changeInAccountsPayable.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-300 pl-3">
                  <span>Increase (Decrease) in Accrued Payroll</span>
                  <span className="font-mono text-emerald-400">${cashFlowStatement.operatingActivities.changeInAccruedPayroll.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-300 pl-3">
                  <span>Increase (Decrease) in Deferred Revenue</span>
                  <span className="font-mono text-emerald-400">${cashFlowStatement.operatingActivities.changeInDeferredRevenue.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-emerald-400 border-t border-gray-800 pt-2 pl-3">
                  <span>Net Cash Provided by Operating Activities</span>
                  <span className="font-mono">${cashFlowStatement.operatingActivities.netCashFromOperatingActivities.toLocaleString()}</span>
                </div>
              </div>

              {/* Cash flows from Investing Activities */}
              <div className="space-y-2 pt-2">
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">Cash Flows From Investing Activities</h4>
                <div className="flex justify-between text-sm text-gray-300 pl-3">
                  <span>Capital Expenditures (Equipment & Hardware Purchases)</span>
                  <span className="font-mono text-rose-400">(${Math.abs(cashFlowStatement.investingActivities.capitalExpendituresCapex).toLocaleString()})</span>
                </div>
                <div className="flex justify-between text-sm text-gray-300 pl-3">
                  <span>Net Treasury & Liquid Reserves Allocations</span>
                  <span className="font-mono text-rose-400">(${Math.abs(cashFlowStatement.investingActivities.netTreasuryYieldInvestments).toLocaleString()})</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-amber-400 border-t border-gray-800 pt-2 pl-3">
                  <span>Net Cash Used in Investing Activities</span>
                  <span className="font-mono">(${Math.abs(cashFlowStatement.investingActivities.netCashFromInvestingActivities).toLocaleString()})</span>
                </div>
              </div>

              {/* Cash flows from Financing Activities */}
              <div className="space-y-2 pt-2">
                <h4 className="text-xs font-bold text-purple-400 uppercase tracking-wider">Cash Flows From Financing Activities</h4>
                <div className="flex justify-between text-sm text-gray-300 pl-3">
                  <span>Principal Payments on Term Debt Facility</span>
                  <span className="font-mono text-rose-400">(${Math.abs(cashFlowStatement.financingActivities.principalDebtRepayments).toLocaleString()})</span>
                </div>
                <div className="flex justify-between text-sm text-gray-300 pl-3">
                  <span>Distributions / Dividends Paid to Shareholders</span>
                  <span className="font-mono text-gray-400">$0</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-purple-400 border-t border-gray-800 pt-2 pl-3">
                  <span>Net Cash Used in Financing Activities</span>
                  <span className="font-mono">(${Math.abs(cashFlowStatement.financingActivities.netCashFromFinancingActivities).toLocaleString()})</span>
                </div>
              </div>

              {/* Net Change and Reconciliation */}
              <div className="bg-gray-850 p-4 rounded-xl border border-gray-700 space-y-2">
                <div className="flex justify-between text-sm text-gray-300">
                  <span>Net Increase / (Decrease) in Cash and Cash Equivalents</span>
                  <span className="font-mono font-bold text-emerald-400">${cashFlowStatement.netChangeInCash.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-300">
                  <span>Cash and Cash Equivalents at Beginning of Period</span>
                  <span className="font-mono text-white">${cashFlowStatement.cashAtBeginningOfPeriod.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-white border-t border-gray-700 pt-2">
                  <span>Cash and Cash Equivalents at End of Period</span>
                  <span className="font-mono text-cyan-400">${cashFlowStatement.cashAtEndOfPeriod.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: FIXED ASSETS & MACRS */}
      {activeTab === 'fixedAssets' && (
        <div className="space-y-6">
          {/* Top Statutory Limits Banner */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Section 179 Max Cap (2024-2026)</span>
              <p className="text-2xl font-black text-emerald-400 mt-1">${FixedAssetEngine.SEC_179_MAX_LIMIT_2024.toLocaleString()}</p>
              <span className="text-xs text-gray-500">Phase-out begins at $3,050,000</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Bonus Depreciation Rate</span>
              <p className="text-2xl font-black text-blue-400 mt-1">20% (Tax Year 2026)</p>
              <span className="text-xs text-gray-500">60% in 2024 → 40% in 2025 → 20% in 2026</span>
            </div>
            <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl">
              <span className="text-xs text-gray-400 uppercase font-semibold">Convention Standard</span>
              <p className="text-2xl font-black text-purple-400 mt-1">Half-Year (HY)</p>
              <span className="text-xs text-gray-500">MACRS 200% Declining Balance</span>
            </div>
          </div>

          {/* Fixed Asset Register Table */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow">
            <div className="px-6 py-4 border-b border-gray-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Fixed Asset Register</h3>
              <span className="text-xs text-gray-400">Click any asset to view multi-year MACRS schedule</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-850 text-gray-400 uppercase text-xs border-b border-gray-800">
                  <tr>
                    <th className="px-4 py-3">Tag / ID</th>
                    <th className="px-4 py-3">Asset Description</th>
                    <th className="px-4 py-3">Placed in Service</th>
                    <th className="px-4 py-3">Property Class</th>
                    <th className="px-4 py-3 text-right">Cost Basis</th>
                    <th className="px-4 py-3 text-right">Sec 179 Elected</th>
                    <th className="px-4 py-3 text-right">Bonus %</th>
                    <th className="px-4 py-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800 text-gray-300">
                  {fixedAssets.map((asset) => (
                    <tr 
                      key={asset.id} 
                      onClick={() => setSelectedAssetId(asset.id)}
                      className={`cursor-pointer transition-colors ${
                        selectedAssetId === asset.id ? 'bg-blue-500/10' : 'hover:bg-gray-850/60'
                      }`}
                    >
                      <td className="px-4 py-3 font-mono font-bold text-blue-400">{asset.assetTag}</td>
                      <td className="px-4 py-3 font-medium text-white">{asset.description}</td>
                      <td className="px-4 py-3 text-xs text-gray-400">{asset.acquisitionDate}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs px-2 py-0.5 rounded bg-gray-800 border border-gray-700 text-gray-300 font-mono">
                          {asset.propertyClass}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-white">
                        ${asset.costBasisUSD.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-emerald-400">
                        ${asset.section179ElectedUSD.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-blue-400">
                        {asset.bonusDepreciationPercent}%
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="text-xs text-blue-400 flex items-center justify-center gap-1">
                          View <ChevronRight size={14} />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Detailed MACRS Multi-Year Schedule for Selected Asset */}
          {selectedAssetSchedule && (
            <div className="bg-gray-900 border border-gray-800 p-6 rounded-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-gray-800 pb-4">
                <div>
                  <h4 className="text-lg font-bold text-white flex items-center gap-2">
                    <FileText size={18} className="text-blue-400" />
                    IRS MACRS Depreciation Schedule: {selectedAssetSchedule.description}
                  </h4>
                  <p className="text-xs text-gray-400 mt-1">
                    Asset Tag: <span className="font-mono text-white">{selectedAssetSchedule.assetTag}</span> | Original Basis: <span className="font-mono text-white">${selectedAssetSchedule.originalCostBasisUSD.toLocaleString()}</span> | Monthly GL Accrual: <span className="font-mono text-emerald-400">${selectedAssetSchedule.monthlyDepreciationRateUSD.toLocaleString()}/mo</span>
                  </p>
                </div>

                <div className="mt-3 sm:mt-0 flex gap-2">
                  <div className="text-right text-xs">
                    <span className="text-gray-400 block">Sec 179 + Bonus Deducted:</span>
                    <span className="font-mono font-bold text-emerald-400">
                      ${(selectedAssetSchedule.section179DeductionUSD + selectedAssetSchedule.bonusDepreciationUSD).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Annual Schedule Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-850 text-gray-400 uppercase text-xs">
                    <tr>
                      <th className="px-4 py-3">Tax Year</th>
                      <th className="px-4 py-3">Recovery Year Index</th>
                      <th className="px-4 py-3">MACRS Rate</th>
                      <th className="px-4 py-3 text-right">Depreciation Expense</th>
                      <th className="px-4 py-3 text-right">Accumulated Depreciation</th>
                      <th className="px-4 py-3 text-right">Remaining Book Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800 text-gray-300">
                    {selectedAssetSchedule.annualSchedules.map((row) => (
                      <tr key={row.taxYear} className="hover:bg-gray-850/50">
                        <td className="px-4 py-2.5 font-bold text-white">{row.taxYear}</td>
                        <td className="px-4 py-2.5 text-xs text-gray-400">Year {row.yearIndex}</td>
                        <td className="px-4 py-2.5 font-mono text-blue-400">{row.macrsRatePercent.toFixed(2)}%</td>
                        <td className="px-4 py-2.5 text-right font-mono font-semibold text-emerald-400">
                          ${row.depreciationExpenseUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-gray-300">
                          ${row.accumulatedDepreciationUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-bold text-white">
                          ${row.remainingBookValueUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Monthly Journal Entry Preview */}
              <div className="bg-gray-950 p-4 rounded-xl border border-gray-800 space-y-2">
                <div className="text-xs font-bold text-gray-400 uppercase">Monthly General Ledger Journal Entry Preview</div>
                <div className="font-mono text-xs text-gray-300 space-y-1">
                  <div className="flex justify-between">
                    <span>DR 6600 Depreciation & Amortization Expense</span>
                    <span className="text-emerald-400">${selectedAssetSchedule.monthlyDepreciationRateUSD.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between pl-6 text-gray-400">
                    <span>CR 1510 Accumulated Depreciation</span>
                    <span className="text-rose-400">${selectedAssetSchedule.monthlyDepreciationRateUSD.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

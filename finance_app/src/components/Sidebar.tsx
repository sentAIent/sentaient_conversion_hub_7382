"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Receipt, Bitcoin, Calculator, ChevronDown, FileText, Target, Layers, FileSpreadsheet, Camera, PieChart, Building2, ShieldCheck, Cpu, RefreshCw, TrendingUp, CreditCard, Key, Globe, FileCheck, Landmark, FolderLock, BookOpen, Scale } from 'lucide-react';
import { useEntity } from '@/context/EntityContext';
import { useState } from 'react';
import LocaleSwitcher from '@/components/LocaleSwitcher';

export default function Sidebar() {
  const { entities, activeEntity, setActiveEntity } = useEntity();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const pathname = usePathname();

  const getLinkClass = (path: string) => {
    const isActive = pathname === path || (path !== '/' && pathname?.startsWith(path));
    return `flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-800 transition-colors ${
      isActive ? 'bg-gray-800 text-blue-400 font-medium' : 'text-gray-300'
    }`;
  };

  return (
    <div className="flex flex-col w-64 bg-gray-900 text-white min-h-screen print-hide">
      <div className="p-6 flex items-center gap-3">
        <img src="/logo.png" alt="Liquid" className="w-8 h-8 object-contain" />
        <h2 className="text-2xl font-bold text-blue-400">Liquid</h2>
      </div>
      
      {/* Entity Switcher */}
      <div className="px-4 mb-6 relative">
        <button 
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          className="w-full flex items-center justify-between bg-gray-800 p-3 rounded-lg hover:bg-gray-700 transition-colors"
        >
          <div className="flex flex-col items-start">
            <span className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Active Entity</span>
            <span className="text-sm font-medium truncate w-40 text-left">{activeEntity?.name || 'Loading...'}</span>
          </div>
          <ChevronDown size={16} className={`text-gray-400 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
        </button>
        
        {isDropdownOpen && (
          <div className="absolute top-full left-4 right-4 mt-1 bg-gray-800 rounded-lg shadow-xl border border-gray-700 overflow-hidden z-10">
            {entities.map(entity => (
              <button
                key={entity.id}
                onClick={() => {
                  setActiveEntity(entity);
                  setIsDropdownOpen(false);
                }}
                className={`w-full text-left px-4 py-3 text-sm hover:bg-gray-700 transition-colors ${activeEntity?.id === entity.id ? 'bg-gray-700 text-blue-400 font-medium' : 'text-gray-300'}`}
              >
                {entity.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <nav className="flex-1 px-4 space-y-2">
        <Link href="/" className={getLinkClass('/')}>
          <LayoutDashboard size={20} />
          <span>Dashboard</span>
        </Link>
        <Link href="/banking" className={getLinkClass('/banking')}>
          <Building2 size={20} />
          <span>Banking & Sync</span>
        </Link>
        <Link href="/analytics" className={getLinkClass('/analytics')}>
          <PieChart size={20} />
          <span>Analytics & Statements</span>
        </Link>
        <Link href="/accounting" className={getLinkClass('/accounting')}>
          <Receipt size={20} />
          <span>Accounting (P&L)</span>
        </Link>
        <Link href="/accounting-pro" className={getLinkClass('/accounting-pro')}>
          <BookOpen size={20} />
          <span>Accounting Pro (COA)</span>
        </Link>
        <Link href="/invoicing" className={getLinkClass('/invoicing')}>
          <FileText size={20} />
          <span>Invoicing</span>
        </Link>
        <Link href="/expenses" className={getLinkClass('/expenses')}>
          <Camera size={20} />
          <span>Expenses & Receipts</span>
        </Link>
        <Link href="/advanced-invoicing" className={getLinkClass('/advanced-invoicing')}>
          <FileSpreadsheet size={20} />
          <span>Advanced Invoicing</span>
        </Link>
        <Link href="/crypto" className={getLinkClass('/crypto')}>
          <Bitcoin size={20} />
          <span>Crypto Tracking</span>
        </Link>
        <Link href="/taxes" className={getLinkClass('/taxes')}>
          <Calculator size={20} />
          <span>Tax Strategies</span>
        </Link>
        <Link href="/tax-prep" className={getLinkClass('/tax-prep')}>
          <Scale size={20} />
          <span>Tax Prep & 1120/1040</span>
        </Link>
        <Link href="/journaling" className={getLinkClass('/journaling')}>
          <Target size={20} />
          <span>Trade Journal</span>
        </Link>
        <Link href="/defi" className={getLinkClass('/defi')}>
          <Layers size={20} />
          <span>DeFi & Staking</span>
        </Link>
        <Link href="/continuous-close" className={getLinkClass('/continuous-close')}>
          <RefreshCw size={20} />
          <span>Continuous Close</span>
        </Link>
        <Link href="/crypto/creator" className={getLinkClass('/crypto/creator')}>
          <Cpu size={20} />
          <span>Token Studio</span>
        </Link>
        <Link href="/solvency" className={getLinkClass('/solvency')}>
          <ShieldCheck size={20} />
          <span>ZK Solvency</span>
        </Link>
        <Link href="/equity" className={getLinkClass('/equity')}>
          <TrendingUp size={20} />
          <span>Equity & 409A</span>
        </Link>
        <Link href="/treasury" className={getLinkClass('/treasury')}>
          <Landmark size={20} />
          <span>Treasury & Runway</span>
        </Link>
        <Link href="/ap-spend" className={getLinkClass('/ap-spend')}>
          <CreditCard size={20} />
          <span>AP & Spend Controls</span>
        </Link>
        <Link href="/safe-multisig" className={getLinkClass('/safe-multisig')}>
          <Key size={20} />
          <span>Safe Multi-Sig</span>
        </Link>
        <Link href="/global-tax" className={getLinkClass('/global-tax')}>
          <Globe size={20} />
          <span>Global Tax & FBAR</span>
        </Link>
        <Link href="/auditor-portal" className={getLinkClass('/auditor-portal')}>
          <FileCheck size={20} />
          <span>Auditor & SOC Vault</span>
        </Link>
        <Link href="/vdr" className={getLinkClass('/vdr')}>
          <FolderLock size={20} />
          <span>VDR & Investors</span>
        </Link>
        <Link href="/trust" className={getLinkClass('/trust')}>
          <ShieldCheck size={20} />
          <span>Trust & SOC 2 Hub</span>
        </Link>
      </nav>
      <div className="p-4 border-t border-gray-800 space-y-2.5">
        <LocaleSwitcher />
        <div className="text-[11px] text-gray-500 flex items-center justify-between">
          <span>Liquid Sovereign v2.4</span>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
        </div>
      </div>
    </div>
  );
}

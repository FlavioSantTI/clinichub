import React from 'react';
import { useBudget } from '../context/BudgetContext';
import { Building2, ChevronDown, Download, RefreshCw, ShieldAlert, Sparkles } from 'lucide-react';

interface HeaderProps {
  onOpenPrintModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenPrintModal }) => {
  const {
    activeClinicId,
    setActiveClinicId,
    clinics,
    activeClinic,
    resetToSampleData,
    clearAllData,
  } = useBudget();

  return (
    <header className="flex items-center justify-between gap-8 px-6 py-3.5 bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      {/* Zone 1: Single element Wordmark with HubClinic Bertuol Logo */}
      <div className="flex items-center gap-3 shrink-0">
        <a href="/" className="flex items-center gap-3 group">
          <svg className="w-9 h-9 shrink-0" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Turquesa H shape */}
            <path d="M22 25C22 21.6863 24.6863 19 28 19H34C37.3137 19 40 21.6863 40 25V45H60V25C60 21.6863 62.6863 19 66 19H72C75.3137 19 78 21.6863 78 25V75C78 78.3137 75.3137 81 72 81H66C62.6863 81 60 78.3137 60 75V57H40V75C40 78.3137 37.3137 81 34 81H28C24.6863 81 22 78.3137 22 75V25Z" fill="#10B2B7" />
            {/* Amarelo c shape / smile arc */}
            <path d="M62 42C62 33.1634 69.1634 26 78 26C86.8366 26 94 33.1634 94 42V58C94 66.8366 86.8366 74 78 74C72.5 74 67.5 71.2 64.5 67" stroke="#FFC414" strokeWidth="8" strokeLinecap="round" />
            <path d="M20 84C35 94 65 94 80 84" stroke="#FFC414" strokeWidth="6" strokeLinecap="round" />
          </svg>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="text-[#17383D] font-bold text-base leading-none tracking-tight">HubClinic</span>
              <span className="text-slate-300 font-light">/</span>
              <span className="text-[#10B2B7] font-semibold text-xs tracking-wide uppercase">Orçamentos</span>
            </div>
            <span className="text-[#52676B] font-medium text-[11px] tracking-widest uppercase mt-0.5">Bertuol</span>
          </div>
        </a>
      </div>

      {/* Zone 2: Multi-Clinic Unit Selector */}
      <div className="hidden md:flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-2 bg-slate-100/80 border border-slate-200 rounded-lg p-1">
          <span className="text-xs font-medium text-slate-500 pl-2 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-slate-400" />
            Unidade:
          </span>
          <div className="relative">
            <select
              value={activeClinicId}
              onChange={(e) => setActiveClinicId(e.target.value)}
              className="appearance-none bg-white border border-slate-200 text-slate-800 text-xs font-semibold rounded-md py-1.5 pl-3 pr-8 shadow-2xs hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 cursor-pointer"
            >
              <option value="ALL">🏢 Todas as Unidades (Visão Consolidada de Rede)</option>
              {clinics.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.unidade || 'Matriz'})
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
          </div>
        </div>

        {activeClinicId !== 'ALL' && activeClinic && (
          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            CNPJ: {activeClinic.cnpj || '12.345.678/0001-90'}
          </span>
        )}
      </div>

      {/* Zone 3: Primary Action Buttons */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          onClick={resetToSampleData}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
          title="Carregar dados modelo com procedimentos e composições"
        >
          <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
          <span>Carregar Exemplo</span>
        </button>

        <button
          onClick={() => {
            const btn = document.getElementById('open-clinicorp-sync-modal');
            if (btn) btn.click();
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors whitespace-nowrap"
        >
          <span>🔌 Clinicorp API</span>
        </button>

        <button
          onClick={() => {
            const btn = document.getElementById('open-supabase-modal');
            if (btn) btn.click();
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors whitespace-nowrap"
        >
          <span>🟢 Supabase (Palmas/Paraíso)</span>
        </button>

        {onOpenPrintModal && (
          <button
            onClick={onOpenPrintModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-2xs transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Memória de Cálculo</span>
          </button>
        )}
      </div>
    </header>
  );
};

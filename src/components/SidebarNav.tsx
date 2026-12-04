import React from 'react';
import {
  BarChart3,
  Calculator,
  Stethoscope,
  Boxes,
  SlidersHorizontal,
  Users,
  Building2,
  FileCheck2,
  Receipt,
} from 'lucide-react';

export type NavTab =
  | 'dashboard'
  | 'proposal'
  | 'simulator'
  | 'procedures'
  | 'catalog'
  | 'parameters'
  | 'professionals'
  | 'multiclinic'
  | 'audit';

interface SidebarNavProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  unvalidatedCount: number;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeTab,
  setActiveTab,
  unvalidatedCount,
}) => {
  const navItems: { id: NavTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    {
      id: 'dashboard',
      label: 'Visão Geral & KPIs',
      icon: <BarChart3 className="w-4 h-4" />,
    },
    {
      id: 'proposal',
      label: 'Proposta Comercial (PIX/Cartão/Boleto)',
      icon: <Receipt className="w-4 h-4 text-emerald-600" />,
    },
    {
      id: 'simulator',
      label: 'Motor Financeiro & Simulador',
      icon: <Calculator className="w-4 h-4 text-sky-600" />,
    },
    {
      id: 'procedures',
      label: 'Custos por Procedimento',
      icon: <Stethoscope className="w-4 h-4" />,
      badge: unvalidatedCount > 0 ? unvalidatedCount : undefined,
    },
    {
      id: 'catalog',
      label: 'Catálogo de Insumos/Labs',
      icon: <Boxes className="w-4 h-4" />,
    },
    {
      id: 'parameters',
      label: 'Parâmetros & Hora-Cadeira',
      icon: <SlidersHorizontal className="w-4 h-4" />,
    },
    {
      id: 'professionals',
      label: 'Equipe & Remuneração',
      icon: <Users className="w-4 h-4" />,
    },
    {
      id: 'multiclinic',
      label: 'Gestão de Unidades (Palmas & Paraíso)',
      icon: <Building2 className="w-4 h-4 text-sky-600" />,
    },
    {
      id: 'audit',
      label: 'Histórico & Auditoria',
      icon: <FileCheck2 className="w-4 h-4" />,
    },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 shrink-0 flex flex-col justify-between h-[calc(100vh-57px)] sticky top-[57px]">
      <div className="p-3 space-y-1">
        <div className="px-3 py-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          Módulos do Sistema
        </div>
        <nav className="space-y-0.5">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-sky-50 text-sky-800 font-semibold border border-sky-100 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={isActive ? 'text-sky-600' : 'text-slate-400'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && (
                  <span className="text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-200 px-1.5 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Info Box */}
      <div className="p-3 border-t border-slate-200 bg-slate-50/60">
        <div className="p-2.5 bg-white border border-slate-200 rounded-lg text-[11px] space-y-1">
          <div className="font-semibold text-slate-800 flex items-center justify-between">
            <span>PRD v0.3 — Cost Engine</span>
            <span className="text-[10px] text-sky-700 font-bold bg-sky-50 px-1.5 py-0.5 rounded">MVP</span>
          </div>
          <p className="text-slate-500 leading-normal">
            Composição direta de custos e emissão de propostas comerciais regulamentadas.
          </p>
        </div>
      </div>
    </aside>
  );
};

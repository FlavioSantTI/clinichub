import React, { useState } from 'react';
import { BudgetProvider, useBudget } from './context/BudgetContext';
import { Header } from './components/Header';
import { SidebarNav, NavTab } from './components/SidebarNav';
import { DashboardView } from './components/views/DashboardView';
import { SimulatorView } from './components/views/SimulatorView';
import { ProceduresView } from './components/views/ProceduresView';
import { CatalogView } from './components/views/CatalogView';
import { ParametersView } from './components/views/ParametersView';
import { ProfessionalsView } from './components/views/ProfessionalsView';
import { MultiClinicView } from './components/views/MultiClinicView';
import { AuditView } from './components/views/AuditView';
import { ProposalView } from './components/views/ProposalView';

import { ClinicorpSyncModal } from './components/ClinicorpSyncModal';
import { SupabaseConfigModal } from './components/SupabaseConfigModal';

function AppContent() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [simulatorProcedureId, setSimulatorProcedureId] = useState<string | undefined>(undefined);
  const [isClinicorpModalOpen, setIsClinicorpModalOpen] = useState(false);
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState(false);

  const { procedures, getProcedureFinancialResult } = useBudget();

  // Calculate count of procedures with missing parameter warnings
  const unvalidatedCount = procedures.filter((p) => {
    const res = getProcedureFinancialResult(p.id);
    return res && !res.is_validated;
  }).length;

  const handleSelectProcedureForSimulator = (procedureId: string) => {
    setSimulatorProcedureId(procedureId);
    setActiveTab('simulator');
  };

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardView
            onSelectProcedureForSimulator={handleSelectProcedureForSimulator}
          />
        );
      case 'proposal':
        return <ProposalView />;
      case 'simulator':
        return <SimulatorView initialProcedureId={simulatorProcedureId} />;
      case 'procedures':
        return <ProceduresView />;
      case 'catalog':
        return <CatalogView />;
      case 'parameters':
        return <ParametersView />;
      case 'professionals':
        return <ProfessionalsView />;
      case 'multiclinic':
        return <MultiClinicView />;
      case 'audit':
        return <AuditView />;
      default:
        return (
          <DashboardView
            onSelectProcedureForSimulator={handleSelectProcedureForSimulator}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Header onOpenPrintModal={() => setActiveTab('audit')} />

      {/* Hidden buttons triggered by Header */}
      <button
        id="open-clinicorp-sync-modal"
        onClick={() => setIsClinicorpModalOpen(true)}
        className="hidden"
      ></button>

      <button
        id="open-supabase-modal"
        onClick={() => setIsSupabaseModalOpen(true)}
        className="hidden"
      ></button>

      <ClinicorpSyncModal
        isOpen={isClinicorpModalOpen}
        onClose={() => setIsClinicorpModalOpen(false)}
      />

      <SupabaseConfigModal
        isOpen={isSupabaseModalOpen}
        onClose={() => setIsSupabaseModalOpen(false)}
      />

      <div className="flex flex-1">
        <SidebarNav
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          unvalidatedCount={unvalidatedCount}
        />

        <main className="flex-1 p-6 max-w-[1600px] overflow-x-hidden">
          {renderActiveView()}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BudgetProvider>
      <AppContent />
    </BudgetProvider>
  );
}

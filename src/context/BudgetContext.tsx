import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  Clinic,
  DbProcedure,
  MonthlyFinancial,
  Patient,
  Professional,
} from '../types/database';
import {
  CatalogItem,
  ClinicGeneralParameters,
  CostAuditLog,
  CostOrigin,
  FinancialMotorResult,
  ProcedureCostComponent,
} from '../types/budget';
import {
  SEED_AUDIT_LOGS,
  SEED_CATALOG,
  SEED_CLINICS,
  SEED_GENERAL_PARAMS,
  SEED_MONTHLY_FINANCIALS,
  SEED_PATIENTS,
  SEED_PROCEDURE_COST_COMPONENTS,
  SEED_PROCEDURES,
  SEED_PROFESSIONALS,
} from '../data/seedData';
import { calculateFinancialMotor, calculatePaymentProposal } from '../utils/financialEngine';
import { PaymentProposalResult } from '../types/budget';
import { fetchSupabaseData } from '../utils/supabaseClient';

interface BudgetContextType {
  // Clinic & Multi-tenant State
  activeClinicId: string; // 'ALL' for consolidated group view, or specific clinic_id
  setActiveClinicId: (id: string) => void;
  clinics: Clinic[];
  activeClinic: Clinic | undefined;
  
  // Data Entities
  monthlyFinancials: MonthlyFinancial[];
  activeMonthlyFinancial: MonthlyFinancial | undefined;
  generalParamsMap: Record<string, ClinicGeneralParameters>;
  activeGeneralParams: ClinicGeneralParameters;
  professionals: Professional[];
  patients: Patient[];
  catalog: CatalogItem[];
  procedures: DbProcedure[];
  costComponents: ProcedureCostComponent[];
  auditLogs: CostAuditLog[];

  // CRUD Actions
  addCatalogItem: (item: Omit<CatalogItem, 'id' | 'created_at' | 'updated_at'>) => void;
  updateCatalogItem: (id: string, updates: Partial<CatalogItem>) => void;
  deleteCatalogItem: (id: string) => void;

  addProcedureCostComponent: (
    component: Omit<ProcedureCostComponent, 'id' | 'created_at' | 'updated_at'>,
    procedureName: string
  ) => void;
  updateProcedureCostComponent: (
    id: string,
    updates: Partial<ProcedureCostComponent>,
    procedureName: string
  ) => void;
  deleteProcedureCostComponent: (id: string, procedureName: string) => void;

  addProcedure: (procedure: Omit<DbProcedure, 'id' | 'created_at'>) => void;
  updateProcedure: (id: string, updates: Partial<DbProcedure>) => void;

  updateClinicGeneralParams: (clinicId: string, params: Partial<ClinicGeneralParameters>) => void;
  updateMonthlyFinancials: (id: string, updates: Partial<MonthlyFinancial>) => void;

  addProfessional: (prof: Omit<Professional, 'id' | 'created_at'>) => void;
  updateProfessional: (id: number, updates: Partial<Professional>) => void;

  addClinicUnit: (clinic: Omit<Clinic, 'id' | 'created_at'>) => void;
  deleteClinicUnit: (id: string) => void;

  // Calculators
  getProcedureCostComponents: (procedureId: string) => ProcedureCostComponent[];
  getProcedureFinancialResult: (procedureId: string, simulatedPrice?: number) => FinancialMotorResult | null;
  getPaymentProposal: (
    selectedProcedureIds: string[],
    patientName: string,
    commercialDiscountPct?: number,
    cardInstallments?: number,
    boletoInstallments?: number,
    customCardDownpayment?: number
  ) => PaymentProposalResult;
  
  // System Actions
  syncClinicorpBudgets: () => void;
  syncSupabaseData: (data: { clinics: any[]; patients: any[]; procedures: any[]; treatments: any[] }) => void;
  resetToSampleData: () => void;
  clearAllData: () => void;
}

const BudgetContext = createContext<BudgetContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'HUBCLINIC_BUDGET_STORE_V1';

export const BudgetProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeClinicId, setActiveClinicId] = useState<string>('11111111-1111-1111-1111-111111111111');

  const [clinics, setClinics] = useState<Clinic[]>(SEED_CLINICS);
  const [monthlyFinancials, setMonthlyFinancials] = useState<MonthlyFinancial[]>(SEED_MONTHLY_FINANCIALS);
  const [generalParamsMap, setGeneralParamsMap] = useState<Record<string, ClinicGeneralParameters>>(SEED_GENERAL_PARAMS);
  const [professionals, setProfessionals] = useState<Professional[]>(SEED_PROFESSIONALS);
  const [patients, setPatients] = useState<Patient[]>(SEED_PATIENTS);
  const [catalog, setCatalog] = useState<CatalogItem[]>(SEED_CATALOG);
  const [procedures, setProcedures] = useState<DbProcedure[]>(SEED_PROCEDURES);
  const [costComponents, setCostComponents] = useState<ProcedureCostComponent[]>(SEED_PROCEDURE_COST_COMPONENTS);
  const [auditLogs, setAuditLogs] = useState<CostAuditLog[]>(SEED_AUDIT_LOGS);

  // Load from localStorage on mount and fetch real data from Supabase
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.clinics?.length) {
          const hasPalmas = parsed.clinics.some((c: any) => c.external_id?.includes('PALMAS') || c.name?.includes('Palmas'));
          if (!hasPalmas) {
            setClinics(SEED_CLINICS);
            setActiveClinicId(SEED_CLINICS[0].id);
          } else {
            setClinics(parsed.clinics);
          }
        }
        if (parsed.monthlyFinancials?.length) setMonthlyFinancials(parsed.monthlyFinancials);
        if (parsed.generalParamsMap) setGeneralParamsMap(parsed.generalParamsMap);
        if (parsed.professionals?.length) setProfessionals(parsed.professionals);
        if (parsed.catalog?.length) setCatalog(parsed.catalog);
        if (parsed.procedures?.length) setProcedures(parsed.procedures);
        if (parsed.costComponents?.length) setCostComponents(parsed.costComponents);
        if (parsed.auditLogs?.length) setAuditLogs(parsed.auditLogs);
      }

      // Automatically fetch real patients and procedures from Supabase database
      fetchSupabaseData()
        .then((sData) => {
          if (sData.patients && sData.patients.length > 0) {
            setPatients(sData.patients);
          }
          if (sData.procedures && sData.procedures.length > 0) {
            setProcedures(sData.procedures);
          }
          if (sData.clinics && sData.clinics.length > 0) {
            setClinics(sData.clinics);
          }
        })
        .catch((err) => {
          console.log('Supabase auto-sync note:', err.message);
        });
    } catch (err) {
      console.error('Error reading localStorage:', err);
    }
  }, []);

  // Save to localStorage on change
  useEffect(() => {
    try {
      localStorage.setItem(
        LOCAL_STORAGE_KEY,
        JSON.stringify({
          clinics,
          monthlyFinancials,
          generalParamsMap,
          professionals,
          catalog,
          procedures,
          costComponents,
          auditLogs,
        })
      );
    } catch (err) {
      console.error('Error writing localStorage:', err);
    }
  }, [clinics, monthlyFinancials, generalParamsMap, professionals, catalog, procedures, costComponents, auditLogs]);

  const activeClinic = clinics.find((c) => c.id === activeClinicId);

  const activeMonthlyFinancial = monthlyFinancials.find(
    (mf) => activeClinicId === 'ALL' || mf.clinic_id === activeClinicId
  ) || monthlyFinancials[0];

  const defaultParamsForClinic = (cId: string): ClinicGeneralParameters => ({
    clinic_id: cId,
    impostos_pj_rate: 6.0,
    impostos_pf_rate: 8.0,
    card_gateway_fee_1x: 2.2,
    card_gateway_fee_12x: 8.4,
    card_anticipation_rate_monthly: 1.8,
    total_chair_count: 4,
    operational_hours_per_month: 160,
    fixed_monthly_costs: 38400,
    chair_hour_rate: 60.0,
    default_min_installment_value: 60,
    target_contribution_margin: 38,
    taxa_pix_discount: 5.0,
    taxa_boleto_emissao: 3.5,
    taxa_boleto_juros_mensal: 2.0,
    boleto_max_installments: 6,
  });

  const activeGeneralParams =
    activeClinicId !== 'ALL' && generalParamsMap[activeClinicId]
      ? generalParamsMap[activeClinicId]
      : defaultParamsForClinic(activeClinicId);

  // Helper log generator
  const logAuditChange = (
    procedureId: string,
    procedureName: string,
    componentName: string,
    fieldChanged: string,
    oldVal: string | number,
    newVal: string | number,
    origin: CostOrigin,
    notes?: string
  ) => {
    const newLog: CostAuditLog = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      clinic_id: activeClinicId === 'ALL' ? clinics[0]?.id || '' : activeClinicId,
      procedure_id: procedureId,
      procedure_name: procedureName,
      component_name: componentName,
      field_changed: fieldChanged,
      old_value: oldVal,
      new_value: newVal,
      origin,
      responsible_user: 'Gestor Financeiro',
      timestamp: new Date().toISOString(),
      notes,
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  // CRUD Implementations
  const addCatalogItem = (item: Omit<CatalogItem, 'id' | 'created_at' | 'updated_at'>) => {
    const now = new Date().toISOString();
    const newItem: CatalogItem = {
      ...item,
      id: `cat-${Date.now()}`,
      created_at: now,
      updated_at: now,
    };
    setCatalog((prev) => [...prev, newItem]);
  };

  const updateCatalogItem = (id: string, updates: Partial<CatalogItem>) => {
    setCatalog((prev) =>
      prev.map((cat) => (cat.id === id ? { ...cat, ...updates, updated_at: new Date().toISOString() } : cat))
    );
  };

  const deleteCatalogItem = (id: string) => {
    setCatalog((prev) => prev.filter((cat) => cat.id !== id));
  };

  const addProcedureCostComponent = (
    component: Omit<ProcedureCostComponent, 'id' | 'created_at' | 'updated_at'>,
    procedureName: string
  ) => {
    const now = new Date().toISOString();
    const newComp: ProcedureCostComponent = {
      ...component,
      id: `pcc-${Date.now()}`,
      created_at: now,
      updated_at: now,
    };
    setCostComponents((prev) => [...prev, newComp]);
    logAuditChange(
      component.procedure_id,
      procedureName,
      component.name,
      'Novo Componente de Custo',
      '-',
      `${component.value} (${component.calc_type})`,
      component.origin,
      'Adicionado à composição de custo do procedimento'
    );
  };

  const updateProcedureCostComponent = (
    id: string,
    updates: Partial<ProcedureCostComponent>,
    procedureName: string
  ) => {
    setCostComponents((prev) => {
      const existing = prev.find((c) => c.id === id);
      if (existing) {
        if (updates.value !== undefined && updates.value !== existing.value) {
          logAuditChange(
            existing.procedure_id,
            procedureName,
            existing.name,
            'Valor de Custo',
            existing.value,
            updates.value,
            updates.origin || existing.origin,
            'Alteração direta na composição'
          );
        }
      }
      return prev.map((comp) =>
        comp.id === id ? { ...comp, ...updates, updated_at: new Date().toISOString() } : comp
      );
    });
  };

  const deleteProcedureCostComponent = (id: string, procedureName: string) => {
    const existing = costComponents.find((c) => c.id === id);
    if (existing) {
      logAuditChange(
        existing.procedure_id,
        procedureName,
        existing.name,
        'Exclusão de Componente',
        existing.name,
        'REMOVIDO',
        existing.origin,
        'Componente removido da composição'
      );
    }
    setCostComponents((prev) => prev.filter((c) => c.id !== id));
  };

  const addProcedure = (procedure: Omit<DbProcedure, 'id' | 'created_at'>) => {
    const newProc: DbProcedure = {
      ...procedure,
      id: `proc-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    setProcedures((prev) => [newProc, ...prev]);
  };

  const updateProcedure = (id: string, updates: Partial<DbProcedure>) => {
    setProcedures((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
  };

  const updateClinicGeneralParams = (clinicId: string, params: Partial<ClinicGeneralParameters>) => {
    setGeneralParamsMap((prev) => {
      const current = prev[clinicId] || defaultParamsForClinic(clinicId);
      const updated = { ...current, ...params };

      // Recalculate chair hour rate if costs or hours changed
      if (params.fixed_monthly_costs !== undefined || params.total_chair_count !== undefined || params.operational_hours_per_month !== undefined) {
        const totalHours = (updated.total_chair_count || 1) * (updated.operational_hours_per_month || 160);
        updated.chair_hour_rate = totalHours > 0 ? (updated.fixed_monthly_costs || 0) / totalHours : 0;
      }

      return { ...prev, [clinicId]: updated };
    });
  };

  const updateMonthlyFinancials = (id: string, updates: Partial<MonthlyFinancial>) => {
    setMonthlyFinancials((prev) =>
      prev.map((mf) => (mf.id === id ? { ...mf, ...updates, updated_at: new Date().toISOString() } : mf))
    );
  };

  const addProfessional = (prof: Omit<Professional, 'id' | 'created_at'>) => {
    const newProf: Professional = {
      ...prof,
      id: Math.floor(Date.now() / 1000),
      created_at: new Date().toISOString(),
    };
    setProfessionals((prev) => [...prev, newProf]);
  };

  const updateProfessional = (id: number, updates: Partial<Professional>) => {
    setProfessionals((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
  };

  const addClinicUnit = (clinic: Omit<Clinic, 'id' | 'created_at'>) => {
    const id = `clinic-${Date.now()}`;
    const newClinic: Clinic = {
      ...clinic,
      id,
      created_at: new Date().toISOString(),
    };
    setClinics((prev) => [...prev, newClinic]);
    setGeneralParamsMap((prev) => ({
      ...prev,
      [id]: defaultParamsForClinic(id),
    }));
  };

  const deleteClinicUnit = (id: string) => {
    if (clinics.length <= 1) {
      return;
    }
    setClinics((prev) => prev.filter((c) => c.id !== id));
    if (activeClinicId === id) {
      const remaining = clinics.filter((c) => c.id !== id);
      setActiveClinicId(remaining[0]?.id || 'ALL');
    }
  };

  // Calculators
  const getProcedureCostComponents = (procedureId: string) => {
    return costComponents.filter((c) => c.procedure_id === procedureId);
  };

  const getProcedureFinancialResult = (procedureId: string, simulatedPrice?: number): FinancialMotorResult | null => {
    const proc = procedures.find((p) => p.id === procedureId);
    if (!proc) return null;

    const comps = getProcedureCostComponents(procedureId);
    const params = generalParamsMap[proc.tenant_id] || defaultParamsForClinic(proc.tenant_id);
    const monthlyFin = monthlyFinancials.find((mf) => mf.clinic_id === proc.tenant_id);

    return calculateFinancialMotor(proc, comps, params, monthlyFin, simulatedPrice);
  };

  const getPaymentProposal = (
    selectedProcedureIds: string[],
    patientName: string,
    commercialDiscountPct: number = 0,
    cardInstallments: number = 12,
    boletoInstallments: number = 6,
    customCardDownpayment: number = 0
  ): PaymentProposalResult => {
    const procs = procedures.filter((p) => selectedProcedureIds.includes(p.id));
    const clinicId = procs[0]?.tenant_id || activeClinicId;
    const params = generalParamsMap[clinicId] || defaultParamsForClinic(clinicId);

    return calculatePaymentProposal(
      procs,
      getProcedureCostComponents,
      params,
      patientName,
      commercialDiscountPct,
      cardInstallments,
      boletoInstallments,
      customCardDownpayment
    );
  };

  const syncClinicorpBudgets = () => {
    const now = new Date().toISOString();
    const targetClinicId = activeClinicId === 'ALL' ? clinics[0]?.id || '11111111-1111-1111-1111-111111111111' : activeClinicId;
    
    const newPatients: Patient[] = [
      {
        id: `pat-cli-${Date.now()}-1`,
        tenant_id: targetClinicId,
        external_id: 55910,
        name: 'Juliana Mendes Rocha (Clinicorp)',
        mobile_phone: '(63) 98456-1234',
        email: 'juliana.rocha@clinicorp.io',
        clinical_record_number: 'PR-CLI-260',
        insurance_plan_name: 'Particular Clinicorp',
        is_active: true,
        is_deleted: false,
        created_at: now,
        updated_at: now,
      },
      {
        id: `pat-cli-${Date.now()}-2`,
        tenant_id: targetClinicId,
        external_id: 55913,
        name: 'Marcos Vinicius da Silva (Clinicorp)',
        mobile_phone: '(63) 99234-5678',
        email: 'marcos.silva@clinicorp.io',
        clinical_record_number: 'PR-CLI-262',
        insurance_plan_name: 'Unimed Odonto',
        is_active: true,
        is_deleted: false,
        created_at: now,
        updated_at: now,
      },
      {
        id: `pat-cli-${Date.now()}-3`,
        tenant_id: targetClinicId,
        external_id: 55920,
        name: 'Fernanda Lima de Oliveira (Clinicorp)',
        mobile_phone: '(63) 98111-2233',
        email: 'fernanda.lima@clinicorp.io',
        clinical_record_number: 'PR-CLI-265',
        insurance_plan_name: 'Particular / Reembolso',
        is_active: true,
        is_deleted: false,
        created_at: now,
        updated_at: now,
      },
    ];

    const newProcs: DbProcedure[] = [
      {
        id: `proc-cli-${Date.now()}-1`,
        tenant_id: targetClinicId,
        patient_id: newPatients[0].id,
        treatment_external_id: 55910,
        description: 'Implante Unitário + Coroa Zircônia',
        amount: 3500.0,
        final_amount: 3200.0,
        specialty: 'Implantodontia',
        tooth: '36',
        dentist_name: 'Dr. Roberto Vasconcelos',
        is_executed: false,
        created_at: now,
      },
      {
        id: `proc-cli-${Date.now()}-2`,
        tenant_id: targetClinicId,
        patient_id: newPatients[1].id,
        treatment_external_id: 55913,
        description: 'Coroa Total em Porcelana Pura (E-max) sobre Dente',
        amount: 2200.0,
        final_amount: 2000.0,
        specialty: 'Prótese Odontológica',
        tooth: '21',
        dentist_name: 'Dr. Roberto Vasconcelos',
        is_executed: false,
        created_at: now,
      },
      {
        id: `proc-cli-${Date.now()}-3`,
        tenant_id: targetClinicId,
        patient_id: newPatients[2].id,
        treatment_external_id: 55920,
        description: 'Alinhadores Ortodônticos Invisíveis (Tratamento Completo)',
        amount: 7500.0,
        final_amount: 6800.0,
        specialty: 'Ortodontia',
        tooth: 'Arcada Total',
        dentist_name: 'Dra. Camila Prado Ferreira',
        is_executed: false,
        created_at: now,
      },
    ];

    const newComps: ProcedureCostComponent[] = [
      {
        id: `pcc-cli-${Date.now()}-1`,
        procedure_id: newProcs[0].id,
        name: 'Bloco Cerâmico E-max CAD/CAM (Lab Partner)',
        category: 'LABORATORIOS',
        calc_type: 'FIXED',
        value: 580.0,
        origin: 'REAL',
        source: 'Clinicorp API v2 / LabSync',
        responsible_user: 'Sincronização Automática',
        created_at: now,
        updated_at: now,
      },
      {
        id: `pcc-cli-${Date.now()}-2`,
        procedure_id: newProcs[1].id,
        name: 'Kit Alinhadores Transparentes ClearCorrect (Lab)',
        category: 'LABORATORIOS',
        calc_type: 'FIXED',
        value: 2100.0,
        origin: 'REAL',
        source: 'Clinicorp API v2 / LabSync',
        responsible_user: 'Sincronização Automática',
        created_at: now,
        updated_at: now,
      },
      {
        id: `pcc-cli-${Date.now()}-3`,
        procedure_id: newProcs[2].id,
        name: 'Implante Cone Morse + Biomaterial (Insumo)',
        category: 'MATERIAIS',
        calc_type: 'UNIT_QTY',
        value: 1,
        unit_cost: 420.0,
        origin: 'REAL',
        source: 'Clinicorp API v2 / Estoque',
        responsible_user: 'Sincronização Automática',
        created_at: now,
        updated_at: now,
      },
    ];

    setPatients((prev) => [...newPatients, ...prev]);
    setProcedures((prev) => [...newProcs, ...prev]);
    setCostComponents((prev) => [...newComps, ...prev]);
  };

  const syncSupabaseData = (data: { clinics: any[]; patients: any[]; procedures: any[]; treatments: any[] }) => {
    if (data.clinics && data.clinics.length > 0) {
      setClinics(data.clinics);
    }
    if (data.patients && data.patients.length > 0) {
      setPatients(data.patients);
    }
    if (data.procedures && data.procedures.length > 0) {
      setProcedures(data.procedures);
    }
  };

  const resetToSampleData = () => {
    setClinics(SEED_CLINICS);
    setMonthlyFinancials(SEED_MONTHLY_FINANCIALS);
    setGeneralParamsMap(SEED_GENERAL_PARAMS);
    setProfessionals(SEED_PROFESSIONALS);
    setPatients(SEED_PATIENTS);
    setCatalog(SEED_CATALOG);
    setProcedures(SEED_PROCEDURES);
    setCostComponents(SEED_PROCEDURE_COST_COMPONENTS);
    setAuditLogs(SEED_AUDIT_LOGS);
    setActiveClinicId('11111111-1111-1111-1111-111111111111');
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  };

  const clearAllData = () => {
    setProcedures([]);
    setCostComponents([]);
    setCatalog([]);
    setAuditLogs([]);
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  };

  return (
    <BudgetContext.Provider
      value={{
        activeClinicId,
        setActiveClinicId,
        clinics,
        activeClinic,
        monthlyFinancials,
        activeMonthlyFinancial,
        generalParamsMap,
        activeGeneralParams,
        professionals,
        patients,
        catalog,
        procedures,
        costComponents,
        auditLogs,
        addCatalogItem,
        updateCatalogItem,
        deleteCatalogItem,
        addProcedureCostComponent,
        updateProcedureCostComponent,
        deleteProcedureCostComponent,
        addProcedure,
        updateProcedure,
        updateClinicGeneralParams,
        updateMonthlyFinancials,
        addProfessional,
        updateProfessional,
        addClinicUnit,
        deleteClinicUnit,
        getProcedureCostComponents,
        getProcedureFinancialResult,
        getPaymentProposal,
        syncClinicorpBudgets,
        syncSupabaseData,
        resetToSampleData,
        clearAllData,
      }}
    >
      {children}
    </BudgetContext.Provider>
  );
};

export const useBudget = () => {
  const context = useContext(BudgetContext);
  if (!context) {
    throw new Error('useBudget must be used within a BudgetProvider');
  }
  return context;
};

/**
/**
 * Types directly corresponding to the PostgreSQL Database Schema (HubClinic / Clinicorp)
 */

export interface Clinic {
  id: string; // uuid
  external_id: string;
  name: string;
  cnpj?: string;
  owner_email?: string;
  created_at: string;
  active: boolean;
  unidade?: string;
}

export interface Patient {
  id: string; // uuid
  tenant_id: string; // uuid (references clinics.id)
  external_id?: number;
  name: string;
  nickname?: string;
  document_id?: string;
  birth_date?: string;
  age?: number;
  sex?: string;
  civil_status?: string;
  profession?: string;
  email?: string;
  mobile_phone?: string;
  landline?: string;
  other_phones?: string;
  zip_code?: string;
  address?: string;
  address_number?: string;
  address_complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  clinical_record_number?: string;
  how_did_meet?: string;
  indication_source?: string;
  insurance_plan_name?: string;
  workplace?: string;
  mother_name?: string;
  father_name?: string;
  person_in_charge?: string;
  person_in_charge_document?: string;
  is_active: boolean;
  is_deleted: boolean;
  external_insert_date?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface MonthlyFinancial {
  id: string; // uuid
  clinic_id: string; // uuid (references clinics.id)
  ref_month: string; // YYYY-MM-DD
  aporte_socios: number;
  capital_de_giro: number;
  nf_emitidas: number;
  impostos_pj: number;
  recibos_emitidos: number;
  impostos_pf: number;
  entrada_sinal_vendas: number;
  contratos_cancelados: number;
  saldo_conta_corrente: number;
  dinheiro_caixa: number;
  fundo_reserva_saldo: number;
  fundo_reserva_uso: number;
  fundo_melhoria_saldo: number;
  fundo_melhoria_uso: number;
  fundo_ferias_saldo: number;
  fundo_ferias_uso: number;
  fundo_outros_saldo: number;
  fundo_outros_uso: number;
  status: 'DRAFT' | 'LOCKED';
  locked_at?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Treatment {
  id: string; // uuid
  tenant_id: string; // uuid (references clinics.id)
  external_id?: number;
  patient_id?: number;
  patient_name?: string;
  dentist_name?: string;
  total_amount?: number;
  status?: string;
  create_date?: string;
  approved_date?: string;
  payment_form?: string;
  installments?: number;
  created_at: string;
  executed_date?: string;
}

export interface DbProcedure {
  id: string; // uuid
  tenant_id: string; // uuid (references clinics.id)
  patient_id?: string; // uuid (references patients.id)
  treatment_external_id?: number;
  description: string;
  amount: number; // Commercial base price
  final_amount: number; // Negotiated price
  specialty?: string;
  tooth?: string;
  dentist_name?: string;
  is_executed: boolean;
  created_at: string;
  executed_date?: string;
}

export interface Professional {
  id: number;
  id_clinicorp?: number;
  nome_completo: string;
  primeironome?: string;
  telefone?: string;
  status: boolean;
  unidade?: string;
  clinic_id: string; // uuid
  created_at: string;
  auth_user_id?: string;
  commission_percentage?: number; // Repasse %
  hourly_rate?: number; // Custo por hora do profissional
}

export interface Appointment {
  id: string; // uuid
  tenant_id: string; // uuid
  patient_id?: string; // uuid
  professional_id: number;
  appointment_date: string; // YYYY-MM-DD
  start_time: string; // HH:mm
  end_time?: string;
  status: number;
  procedure_description?: string;
  notes?: string;
  external_id?: number;
  created_at: string;
  updated_at: string;
}

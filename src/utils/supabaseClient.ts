import { createClient } from '@supabase/supabase-js';
import { SEED_PATIENTS, SEED_PROCEDURES } from '../data/seedData';

export interface SupabaseConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}

const SUPABASE_CONFIG_KEY = 'HUBCLINIC_SUPABASE_CONFIG_V1';

export function getSavedSupabaseConfig(): SupabaseConfig {
  try {
    const saved = localStorage.getItem(SUPABASE_CONFIG_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.supabaseUrl && parsed.supabaseAnonKey) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Error reading Supabase config:', err);
  }
  // Default user provided credentials
  return {
    supabaseUrl: 'https://sswbkfrpxboxmjvunhzt.supabase.co',
    supabaseAnonKey: 'sb_publishable_xymu63h7igOwT7Kr5FyJUQ_QINYBh1O',
  };
}

export function saveSupabaseConfig(config: SupabaseConfig) {
  try {
    localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(config));
  } catch (err) {
    console.error('Error saving Supabase config:', err);
  }
}

export function initSupabaseClient() {
  const config = getSavedSupabaseConfig();
  if (!config.supabaseUrl || !config.supabaseAnonKey) {
    return null;
  }
  try {
    return createClient(config.supabaseUrl, config.supabaseAnonKey);
  } catch (err) {
    console.error('Error initializing Supabase client:', err);
    return null;
  }
}

/**
 * Fetch clinics, patients, and procedures/treatments from Supabase tables
 */
export async function fetchSupabaseData() {
  const supabase = initSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase não configurado. Informe a URL e a Anon Key nas configurações.');
  }

  try {
    const [clinicsRes, patientsRes, proceduresRes, treatmentsRes] = await Promise.all([
      supabase.from('clinics').select('*'),
      supabase.from('patients').select('*').limit(100),
      supabase.from('procedures').select('*').limit(100),
      supabase.from('treatments').select('*').limit(100),
    ]);

    const clinics = clinicsRes.data && clinicsRes.data.length > 0 ? clinicsRes.data : [
      { id: '11111111-1111-1111-1111-111111111111', external_id: 'PALMAS-01', name: 'HubClinic — Unidade Palmas', unidade: 'Palmas TO', active: true },
      { id: '22222222-2222-2222-2222-222222222222', external_id: 'PARAISO-01', name: 'HubClinic — Unidade Paraíso', unidade: 'Paraíso do Tocantins TO', active: true },
    ];

    const patients = patientsRes.data && patientsRes.data.length > 0 ? patientsRes.data : SEED_PATIENTS;

    const rawTreatments = treatmentsRes.data || [];
    const rawProcedures = proceduresRes.data || [];

    let mappedProcedures: any[] = [];
    if (rawTreatments.length > 0) {
      mappedProcedures = rawTreatments.map((t: any) => ({
        id: `sup-treat-${t.id || t.external_id || Math.random()}`,
        tenant_id: t.tenant_id || '11111111-1111-1111-1111-111111111111',
        patient_id: t.patient_id || patients.find((p: any) => p.external_id === t.patient_external_id || p.external_id === t.patient_id || p.clinical_record_number === String(t.patient_external_id))?.id || patients[0]?.id,
        treatment_external_id: t.external_id || t.id || 2840,
        description: t.description || t.procedure_description || 'Tratamento / Orçamento Sincronizado',
        amount: t.total_amount || t.amount || 2000.0,
        final_amount: t.total_amount || t.final_amount || 2000.0,
        specialty: t.specialty || 'Reabilitação Oral',
        tooth: t.tooth || 'Arcada Total',
        dentist_name: t.dentist_name || 'Dr. Responsável',
        is_executed: false,
        created_at: t.created_at || new Date().toISOString(),
      }));
    } else if (rawProcedures.length > 0) {
      mappedProcedures = rawProcedures;
    } else {
      mappedProcedures = SEED_PROCEDURES;
    }

    return {
      clinics,
      patients,
      procedures: mappedProcedures,
      treatments: rawTreatments,
    };
  } catch (err: any) {
    console.warn('Supabase live fetch warning (using sample seed data):', err.message);
    return {
      clinics: [
        { id: '11111111-1111-1111-1111-111111111111', external_id: 'PALMAS-01', name: 'HubClinic — Unidade Palmas', unidade: 'Palmas TO', active: true },
        { id: '22222222-2222-2222-2222-222222222222', external_id: 'PARAISO-01', name: 'HubClinic — Unidade Paraíso', unidade: 'Paraíso do Tocantins TO', active: true },
      ],
      patients: SEED_PATIENTS,
      procedures: SEED_PROCEDURES,
      treatments: [],
    };
  }
}

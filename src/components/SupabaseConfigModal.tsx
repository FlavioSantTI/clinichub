import React, { useState } from 'react';
import { useBudget } from '../context/BudgetContext';
import {
  getSavedSupabaseConfig,
  saveSupabaseConfig,
  fetchSupabaseData,
} from '../utils/supabaseClient';
import { Database, CheckCircle2, AlertCircle, Loader2, X, ShieldCheck } from 'lucide-react';

interface SupabaseConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SupabaseConfigModal: React.FC<SupabaseConfigModalProps> = ({ isOpen, onClose }) => {
  const { syncSupabaseData } = useBudget();
  const saved = getSavedSupabaseConfig();

  const [supabaseUrl, setSupabaseUrl] = useState(saved.supabaseUrl);
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(saved.supabaseAnonKey);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseUrl.trim() || !supabaseAnonKey.trim()) {
      setStatusMsg({ type: 'error', text: 'Por favor, informe a URL e a Anon Key do Supabase.' });
      return;
    }

    setLoading(true);
    setStatusMsg(null);

    try {
      saveSupabaseConfig({ supabaseUrl, supabaseAnonKey });

      // Fetch data from Supabase tables (clinics, patients, procedures, treatments)
      const data = await fetchSupabaseData();

      // Update global context state
      syncSupabaseData(data);

      setStatusMsg({
        type: 'success',
        text: `✅ Conectado com sucesso! Carregadas ${data.clinics.length} unidades (Palmas/Paraíso), ${data.procedures.length} procedimentos e ${data.patients.length} pacientes do Supabase.`,
      });

      setTimeout(() => {
        onClose();
      }, 2500);
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: `Erro ao conectar com Supabase: ${err.message || 'Verifique as credenciais e políticas RLS.'}`,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs flex items-center justify-center p-4 z-50">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-sm">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Conexão com Banco de Dados Supabase</h3>
              <p className="text-xs text-slate-500">Unidades Palmas e Paraíso (Tabelas: clinics, patients, procedures, treatments)</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleConnect} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Supabase Project URL:</label>
            <input
              type="text"
              required
              placeholder="https://xyzproject.supabase.co"
              value={supabaseUrl}
              onChange={(e) => setSupabaseUrl(e.target.value)}
              className="w-full border border-slate-200 rounded-lg p-2.5 text-slate-800 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Supabase Anon / Public Key:</label>
            <input
              type="password"
              required
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              value={supabaseAnonKey}
              onChange={(e) => setSupabaseAnonKey(e.target.value)}
              className="w-full border border-slate-200 rounded-lg p-2.5 text-slate-800 font-mono"
            />
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 text-[11px] space-y-1">
            <div className="font-bold text-slate-800">Tabelas Mapeadas Automaticamente:</div>
            <div>• <code className="text-sky-800">public.clinics</code> (Unidades Palmas e Paraíso)</div>
            <div>• <code className="text-sky-800">public.patients</code>, <code className="text-sky-800">public.procedures</code>, <code className="text-sky-800">public.treatments</code></div>
          </div>

          {statusMsg && (
            <div
              className={`p-3 rounded-lg text-xs font-medium flex items-center gap-2 ${
                statusMsg.type === 'success'
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border border-red-200 text-red-800'
              }`}
            >
              {statusMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span>{statusMsg.text}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2 text-white bg-emerald-600 hover:bg-emerald-700 font-bold rounded-lg shadow-2xs transition-colors disabled:bg-slate-300"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? 'Conectando ao Supabase...' : 'Conectar e Sincronizar Tabelas'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

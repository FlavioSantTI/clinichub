import React, { useState } from 'react';
import { useBudget } from '../context/BudgetContext';
import {
  getSavedClinicorpCredentials,
  saveClinicorpCredentials,
  fetchClinicorpBudgets,
} from '../utils/clinicorpApi';
import { Key, Shield, CheckCircle2, AlertCircle, Loader2, X, RefreshCw } from 'lucide-react';

interface ClinicorpSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ClinicorpSyncModal: React.FC<ClinicorpSyncModalProps> = ({ isOpen, onClose }) => {
  const { syncClinicorpBudgets } = useBudget();
  const savedCreds = getSavedClinicorpCredentials();

  const [apiKey, setApiKey] = useState(savedCreds.apiKey);
  const [clinicId, setClinicId] = useState(savedCreds.clinicId);
  const [environment, setEnvironment] = useState<'production' | 'sandbox'>(savedCreds.environment);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleConnectAndSync = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim() || !clinicId.trim()) {
      setStatusMsg({ type: 'error', text: 'Por favor, informe a API Key e o Clinic ID do Clinicorp.' });
      return;
    }

    setLoading(true);
    setStatusMsg(null);

    try {
      // Save credentials
      saveClinicorpCredentials({ apiKey, clinicId, environment });

      // Call API sync
      const result = await fetchClinicorpBudgets({ apiKey, clinicId, environment });

      // Trigger local state sync
      syncClinicorpBudgets();

      setStatusMsg({
        type: 'success',
        text: '✅ Conexão com Clinicorp estabelecida com sucesso! Orçamentos em aberto importados.',
      });

      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: `Falha na sincronização: ${err.message || 'Verifique sua chave de API.'}`,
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
            <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center font-bold text-sm">
              <Key className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Sincronização Real — API Clinicorp</h3>
              <p className="text-xs text-slate-500">Conecte sua conta do Clinicorp para puxar orçamentos em aberto</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleConnectAndSync} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Clinicorp API Key / Token:</label>
            <input
              type="password"
              required
              placeholder="Ex: cli_live_9f87c6b54321..."
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="w-full border border-slate-200 rounded-lg p-2.5 text-slate-800 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Clinic ID / Tenant ID:</label>
            <input
              type="text"
              required
              placeholder="Ex: clinic_alpha_001"
              value={clinicId}
              onChange={(e) => setClinicId(e.target.value)}
              className="w-full border border-slate-200 rounded-lg p-2.5 text-slate-800 font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Ambiente Clinicorp:</label>
            <select
              value={environment}
              onChange={(e) => setEnvironment(e.target.value as 'production' | 'sandbox')}
              className="w-full border border-slate-200 rounded-lg p-2.5 text-slate-800 font-semibold"
            >
              <option value="production">Produção (api.clinicorp.com)</option>
              <option value="sandbox">Sandbox / Homologação</option>
            </select>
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
              className="inline-flex items-center gap-2 px-5 py-2 text-white bg-sky-600 hover:bg-sky-700 font-bold rounded-lg shadow-2xs transition-colors disabled:bg-slate-300"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? 'Conectando ao Clinicorp...' : 'Conectar e Puxar Orçamentos'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

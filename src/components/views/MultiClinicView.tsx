import React, { useState } from 'react';
import { useBudget } from '../../context/BudgetContext';
import { Building2, Plus, ArrowUpRight, ShieldCheck, CheckCircle2, Trash2 } from 'lucide-react';

export const MultiClinicView: React.FC = () => {
  const { clinics, generalParamsMap, monthlyFinancials, addClinicUnit, deleteClinicUnit, setActiveClinicId, resetToSampleData } = useBudget();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [unidade, setUnidade] = useState('');
  const [email, setEmail] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    addClinicUnit({
      external_id: `CLI-00${clinics.length + 1}`,
      name,
      cnpj,
      unidade,
      owner_email: email,
      active: true,
    });

    setName('');
    setCnpj('');
    setUnidade('');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full w-fit">
            <Building2 className="w-3.5 h-3.5" />
            <span>Gestão Multiclínica & Visão Grupo de Rede</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">
            Rede de Unidades Odontológicas ({clinics.length} Unidades)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Compare custos operacionais, hora-cadeira e capital de giro entre Palmas e Paraíso.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              if (window.confirm('Deseja restaurar as unidades padrão Palmas e Paraíso?')) {
                resetToSampleData();
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <span>Restaurar Palmas & Paraíso</span>
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-2xs transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Cadastrar Nova Unidade</span>
          </button>
        </div>
      </div>

      {/* Grid of Clinic Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {clinics.map((clinic) => {
          const params = generalParamsMap[clinic.id] || {
            chair_hour_rate: 60,
            total_chair_count: 4,
            fixed_monthly_costs: 38400,
            impostos_pj_rate: 6.0,
          };

          const mFin = monthlyFinancials.find((mf) => mf.clinic_id === clinic.id);

          return (
            <div
              key={clinic.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex flex-col justify-between space-y-4 hover:border-sky-300 transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-sky-800 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded">
                    {clinic.external_id || 'CLI-001'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    Ativa
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-900">{clinic.name}</h3>
                <div className="text-xs text-slate-500">
                  CNPJ: {clinic.cnpj || '12.345.678/0001-90'} · {clinic.unidade || 'Matriz'}
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg space-y-2 text-xs font-mono tabular-nums">
                <div className="flex justify-between text-slate-600">
                  <span className="font-sans">Cadeiras Operacionais:</span>
                  <span className="font-bold text-slate-900">{params.total_chair_count} un.</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span className="font-sans">Custo Hora-Cadeira:</span>
                  <span className="font-bold text-sky-800">
                    R$ {params.chair_hour_rate ? params.chair_hour_rate.toFixed(2) : '60.00'} / h
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span className="font-sans">Custo Fixo Mensal:</span>
                  <span className="font-bold text-slate-900">
                    R$ {params.fixed_monthly_costs ? params.fixed_monthly_costs.toLocaleString('pt-BR') : '38.400'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600 border-t border-slate-200 pt-1.5">
                  <span className="font-sans">Capital de Giro Discrecional:</span>
                  <span className="font-bold text-emerald-700">
                    R$ {mFin?.capital_de_giro ? mFin.capital_de_giro.toLocaleString('pt-BR') : '65.000'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  onClick={() => setActiveClinicId(clinic.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-sky-50 hover:text-sky-800 hover:border-sky-200 border border-slate-200 rounded-lg transition-colors"
                >
                  <span>Acessar Painel</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => deleteClinicUnit(clinic.id)}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 border border-slate-200 rounded-lg transition-colors"
                  title="Excluir unidade"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-3">
              Cadastrar Nova Unidade / Clínica
            </h3>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nome da Clínica/Unidade:</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: OdontoAlpha — Unidade Moema"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">CNPJ:</label>
                <input
                  type="text"
                  required
                  placeholder="12.345.678/0004-33"
                  value={cnpj}
                  onChange={(e) => setCnpj(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Apelido/Região Unidade:</label>
                <input
                  type="text"
                  placeholder="Ex: Moema SP"
                  value={unidade}
                  onChange={(e) => setUnidade(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">E-mail do Gestor:</label>
                <input
                  type="email"
                  placeholder="gestao.moema@odontoalpha.com.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-white bg-sky-600 hover:bg-sky-700 font-bold rounded-lg"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

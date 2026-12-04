import React, { useState } from 'react';
import { useBudget } from '../../context/BudgetContext';
import { Users, Plus, Phone, Award, ShieldCheck, Trash2 } from 'lucide-react';

export const ProfessionalsView: React.FC = () => {
  const { professionals, addProfessional, updateProfessional } = useBudget();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [unidade, setUnidade] = useState('Centro SP');
  const [commission, setCommission] = useState<number>(30);
  const [hourlyRate, setHourlyRate] = useState<number>(120);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return;

    addProfessional({
      nome_completo: nome,
      primeironome: nome.split(' ')[0],
      telefone,
      unidade,
      status: true,
      clinic_id: '11111111-1111-1111-1111-111111111111',
      commission_percentage: commission,
      hourly_rate: hourlyRate,
    });

    setNome('');
    setTelefone('');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full w-fit">
            <Users className="w-3.5 h-3.5" />
            <span>Equipe Clínica & Regras de Remuneração</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Profissionais & Repasses Mão de Obra</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Cadastro de cirurgiões-dentistas, porcentagens de comissão e custo/hora de trabalho.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-2xs transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Cadastrar Profissional</span>
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="p-3">ID Clinicorp</th>
                <th className="p-3">Nome Completo</th>
                <th className="p-3">Unidade Atribuição</th>
                <th className="p-3">Telefone</th>
                <th className="p-3">Repasse / Comissão %</th>
                <th className="p-3">Custo-Hora Médio</th>
                <th className="p-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
              {professionals.map((prof) => (
                <tr key={prof.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-3 text-slate-500">#{prof.id_clinicorp || prof.id}</td>
                  <td className="p-3 font-sans font-bold text-slate-900">{prof.nome_completo}</td>
                  <td className="p-3 font-sans text-slate-700">{prof.unidade || 'Centro SP'}</td>
                  <td className="p-3 font-sans text-slate-600">{prof.telefone || 'N/A'}</td>
                  <td className="p-3 font-bold text-sky-800 font-sans">
                    <span className="bg-sky-50 border border-sky-200 px-2 py-0.5 rounded">
                      {prof.commission_percentage || 30}% do procedimento
                    </span>
                  </td>
                  <td className="p-3 text-slate-900 font-bold">
                    R$ {prof.hourly_rate ? prof.hourly_rate.toFixed(2) : '120.00'} / h
                  </td>
                  <td className="p-3 text-center font-sans">
                    <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-[11px] font-bold">
                      Ativo
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-3">
              Cadastrar Profissional Clínico
            </h3>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nome Completo:</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Dr. Henrique Moreira"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Telefone:</label>
                <input
                  type="text"
                  placeholder="(11) 99999-8888"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Comissão Repasse (%):</label>
                  <input
                    type="number"
                    step="any"
                    value={commission}
                    onChange={(e) => setCommission(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Custo-Hora (R$):</label>
                  <input
                    type="number"
                    step="any"
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg p-2 text-slate-800"
                  />
                </div>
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

import React, { useState } from 'react';
import { useBudget } from '../../context/BudgetContext';
import { FileCheck2, Printer, Shield, History, Clock, User, ArrowRight } from 'lucide-react';

export const AuditView: React.FC = () => {
  const { auditLogs, procedures, activeClinic, getProcedureFinancialResult, getProcedureCostComponents } = useBudget();

  const [selectedProcedureForPrint, setSelectedProcedureForPrint] = useState<string>(procedures[0]?.id || '');

  const procToPrint = procedures.find((p) => p.id === selectedProcedureForPrint) || procedures[0];
  const finToPrint = procToPrint ? getProcedureFinancialResult(procToPrint.id) : null;
  const compsToPrint = procToPrint ? getProcedureCostComponents(procToPrint.id) : [];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Print-Only CSS */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-memoria, #printable-memoria * {
            visibility: visible;
          }
          #printable-memoria {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}</style>

      {/* Top Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full w-fit">
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Histórico de Alterações, Vigência & Auditoria</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Trilha de Auditoria e Memória de Cálculo</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Rastreabilidade das modificações nos custos, classificação de fontes e exportação de laudos.
          </p>
        </div>

        <button
          onClick={handlePrint}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-2xs transition-colors shrink-0"
        >
          <Printer className="w-4 h-4" />
          <span>Imprimir Memória de Cálculo</span>
        </button>
      </div>

      {/* Printable Sheet Preview Section */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-4" id="printable-memoria">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              MEMÓRIA DE CÁLCULO FINANCEIRO — PRD v0.3
            </span>
            <h2 className="text-lg font-bold text-slate-900 mt-1">
              {procToPrint?.description || 'Procedimento Selecionado'}
            </h2>
            <div className="text-xs text-slate-500">
              {activeClinic?.name || 'OdontoAlpha'} · CNPJ: {activeClinic?.cnpj || '12.345.678/0001-90'}
            </div>
          </div>

          <div className="w-full sm:w-64">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Selecionar Procedimento para Laudo:
            </label>
            <select
              value={selectedProcedureForPrint}
              onChange={(e) => setSelectedProcedureForPrint(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 text-xs rounded-lg p-2 font-semibold text-slate-800"
            >
              {procedures.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.description}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Printable Details Grid */}
        {finToPrint && (
          <div className="space-y-4 text-xs font-mono tabular-nums">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <div>
                <span className="text-[10px] text-slate-500 font-sans block">Preço Comercial:</span>
                <span className="font-bold text-slate-900 text-sm">
                  R$ {finToPrint.commercial_amount.toFixed(2)}
                </span>
              </div>

              <div>
                <span className="text-[10px] text-slate-500 font-sans block">Custo Total Direto:</span>
                <span className="font-bold text-slate-900 text-sm">
                  R$ {finToPrint.total_estimated_cost.toFixed(2)}
                </span>
              </div>

              <div>
                <span className="text-[10px] text-slate-500 font-sans block">Margem Contribuição:</span>
                <span className="font-bold text-emerald-700 text-sm">
                  R$ {finToPrint.contribution_margin_amount.toFixed(2)} ({finToPrint.contribution_margin_percentage.toFixed(1)}%)
                </span>
              </div>

              <div>
                <span className="text-[10px] text-slate-500 font-sans block">Preço Mínimo Rec.:</span>
                <span className="font-bold text-sky-800 text-sm">
                  R$ {finToPrint.minimum_sales_price.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Detailed Component Breakdown */}
            <div className="space-y-2">
              <h3 className="font-sans font-bold text-slate-800 text-xs">
                Detalhamento dos Componentes de Custo
              </h3>
              <table className="w-full text-left text-xs border border-slate-200">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 font-semibold font-sans">
                    <th className="p-2 border-b border-slate-200">Componente</th>
                    <th className="p-2 border-b border-slate-200">Categoria</th>
                    <th className="p-2 border-b border-slate-200">Tipo Cálculo</th>
                    <th className="p-2 border-b border-slate-200">Origem</th>
                    <th className="p-2 border-b border-slate-200">Fonte</th>
                    <th className="p-2 border-b border-slate-200 text-right">Valor Final</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {compsToPrint.map((c) => (
                    <tr key={c.id}>
                      <td className="p-2 font-sans font-medium text-slate-900">{c.name}</td>
                      <td className="p-2 font-sans text-slate-600">{c.category}</td>
                      <td className="p-2 font-sans text-slate-600">{c.calc_type}</td>
                      <td className="p-2 font-sans">
                        <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[10px] font-bold text-slate-700">
                          {c.origin}
                        </span>
                      </td>
                      <td className="p-2 font-sans text-slate-500">{c.source}</td>
                      <td className="p-2 font-bold text-slate-900 text-right">
                        {c.calc_type === 'UNIT_QTY'
                          ? `R$ ${((c.value || 0) * (c.unit_cost || 0)).toFixed(2)}`
                          : c.calc_type === 'PERCENTAGE'
                          ? `${c.value}%`
                          : `R$ ${c.value.toFixed(2)}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Audit Log Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <History className="w-4 h-4 text-sky-600" />
          <span>Histórico de Auditoria de Custos</span>
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="p-3">Data / Hora</th>
                <th className="p-3">Procedimento</th>
                <th className="p-3">Componente / Campo</th>
                <th className="p-3">De (Valor Antigo)</th>
                <th className="p-3">Para (Novo Valor)</th>
                <th className="p-3">Origem</th>
                <th className="p-3">Responsável</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-3 text-slate-500 font-sans text-[11px]">
                    {new Date(log.timestamp).toLocaleString('pt-BR')}
                  </td>
                  <td className="p-3 font-sans font-semibold text-slate-900">{log.procedure_name}</td>
                  <td className="p-3 font-sans text-slate-700">
                    <span className="font-medium text-slate-900">{log.component_name}</span>
                    <span className="text-slate-400 block text-[10px]">{log.field_changed}</span>
                  </td>
                  <td className="p-3 text-slate-500">{String(log.old_value)}</td>
                  <td className="p-3 font-bold text-sky-900">{String(log.new_value)}</td>
                  <td className="p-3 font-sans">
                    <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-bold">
                      {log.origin}
                    </span>
                  </td>
                  <td className="p-3 font-sans text-slate-600">{log.responsible_user}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

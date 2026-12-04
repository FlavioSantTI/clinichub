import React, { useState } from 'react';
import { formatCurrency } from '../../utils/formatters';
import { useBudget } from '../../context/BudgetContext';
import {
  Receipt,
  CheckSquare,
  Square,
  Printer,
  Copy,
  CheckCircle2,
  AlertTriangle,
  Info,
  ShieldCheck,
  Building2,
  UserCheck,
  Percent,
  Sliders,
  Sparkles,
  Layers,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export const ProposalView: React.FC = () => {
  const {
    procedures,
    patients,
    activeClinic,
    activeGeneralParams,
    getProcedureCostComponents,
    getPaymentProposal,
  } = useBudget();

  const defaultPatient = patients.find((p) => p.external_id === 55913 || p.name.includes('Marcos')) || patients[2] || patients[0];

  // Selected Patient
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    defaultPatient?.id || 'pat-cli-2'
  );

  const activePatient = patients.find((p) => p.id === selectedPatientId) || patients[0];

  // Selected Procedures Checklist (default to patient's procedures)
  const [selectedProcIds, setSelectedProcIds] = useState<string[]>(
    procedures.filter((p) => p.patient_id === (defaultPatient?.id || 'pat-cli-2')).map((p) => p.id)
  );

  React.useEffect(() => {
    const activePat = patients.find((pt) => pt.id === selectedPatientId);
    const patientProcs = selectedPatientId === 'ALL'
      ? procedures
      : procedures.filter((p) =>
          p.patient_id === selectedPatientId ||
          (activePat && (
            String(p.patient_id) === String(activePat.id) ||
            String(p.patient_id) === String(activePat.external_id) ||
            String(p.patient_id) === String(activePat.clinical_record_number)
          ))
        );

    if (patientProcs.length > 0) {
      setSelectedProcIds(patientProcs.map((p) => p.id));
    } else {
      setSelectedProcIds(procedures.map((p) => p.id));
    }
  }, [selectedPatientId, procedures, patients]);

  // Proposal Controls
  const [commercialDiscountPct, setCommercialDiscountPct] = useState<number>(0);
  const [cardInstallments, setCardInstallments] = useState<number>(12);
  const [boletoInstallments, setBoletoInstallments] = useState<number>(6);
  const [customDownpayment, setCustomDownpayment] = useState<number>(0);

  const [patientSearch, setPatientSearch] = useState<string>('');
  const filteredPatients = patientSearch.trim().length >= 3
    ? patients.filter((p) => p.name.toLowerCase().includes(patientSearch.toLowerCase()) || (p.clinical_record_number && p.clinical_record_number.includes(patientSearch)))
    : patients;

  const [copiedNotification, setCopiedNotification] = useState(false);
  const [showItemizedInsumos, setShowItemizedInsumos] = useState(true);

  const toggleProcedure = (id: string) => {
    setSelectedProcIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const selectAllProcedures = () => {
    setSelectedProcIds(procedures.map((p) => p.id));
  };

  const deselectAllProcedures = () => {
    setSelectedProcIds([]);
  };

  // Compute proposal using Motor Financeiro
  const proposal = getPaymentProposal(
    selectedProcIds,
    activePatient?.name || 'Mariana Duarte Souza',
    commercialDiscountPct,
    cardInstallments,
    boletoInstallments,
    customDownpayment
  );

  const selectedProceduresList = procedures.filter((p) =>
    selectedProcIds.includes(p.id)
  );

  // Collect itemized direct materials and lab cost items across selected procedures
  const itemizedInsumosList = selectedProceduresList.flatMap((proc) => {
    const comps = getProcedureCostComponents(proc.id);
    const gross = proc.final_amount > 0 ? proc.final_amount : proc.amount;

    return comps
      .filter((c) => c.category === 'MATERIAIS' || c.category === 'LABORATORIOS')
      .map((c) => {
        let calcVal = 0;
        if (c.calc_type === 'UNIT_QTY') {
          calcVal = (c.value || 0) * (c.unit_cost || 0);
        } else if (c.calc_type === 'FIXED') {
          calcVal = c.value;
        } else if (c.calc_type === 'PERCENTAGE') {
          calcVal = (gross * c.value) / 100;
        }

        return {
          procedureId: proc.id,
          procedureName: proc.description,
          itemName: c.name,
          category: c.category,
          calcType: c.calc_type,
          source: c.source || 'Database Clinicorp',
          origin: c.origin,
          costValue: calcVal,
        };
      });
  });

  const handlePrintProposal = () => {
    window.print();
  };

  const handleCopyProposalText = () => {
    const text = `
🏥 PROPOSTA COMERCIAL & CONDIÇÕES DE PAGAMENTO
Clínica: ${activeClinic?.name || 'OdontoAlpha'} (CNPJ: ${activeClinic?.cnpj || '12.345.678/0001-90'})
Paciente: ${proposal.patient_name} | Validade: ${proposal.valid_until_date} (15 dias)

1. DEMONSTRATIVO DE CUSTOS E PROCEDIMENTOS:
${selectedProceduresList
  .map(
    (p) =>
      `• ${p.description} (${p.specialty || 'Geral'}): R$ ${(p.final_amount || p.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
  )
  .join('\n')}

• Custo de Insumos/Materiais Diretos (Database): R$ ${proposal.total_materials_cost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
• Custo de Laboratório Externalizado/Prótese (Database): R$ ${proposal.total_lab_cost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
• CUSTO DIRETO TOTAL EXIGIDO À VISTA / ENTRADA: R$ ${proposal.total_direct_cost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
• VALOR TOTAL BRUTO DO TRATAMENTO: R$ ${proposal.final_gross_amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}

DETALHAMENTO DE INSUMOS E LABORATÓRIOS (CONSULTADO NO BANCO DE DADOS):
${itemizedInsumosList
  .map(
    (i) =>
      `  - [${i.category}] ${i.itemName} (${i.procedureName}): R$ ${i.costValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
  )
  .join('\n')}

2. QUADRO DE CONDIÇÕES DE PAGAMENTO:
--------------------------------------------------------------------------------
Modalidade          | Entrada Mínima        | Parc. Máx | Valor Parcela | Total Final
PIX / À Vista       | 100% (R$ ${proposal.pix.total_final.toFixed(2)})| 1x        | R$ ${proposal.pix.total_final.toFixed(2)} | R$ ${proposal.pix.total_final.toFixed(2)} (${proposal.pix.discount_percentage}% desc)
Cartão de Crédito   | R$ ${proposal.card.downpayment_amount.toFixed(2)}          | Até ${proposal.card.installments}x    | R$ ${proposal.card.installment_amount.toFixed(2)}   | R$ ${proposal.card.total_final.toFixed(2)}
Boleto Bancário     | R$ ${proposal.boleto.downpayment_amount.toFixed(2)} (Insumos) | Até ${proposal.boleto.installments}x    | R$ ${proposal.boleto.installment_amount.toFixed(2)}   | R$ ${proposal.boleto.total_final.toFixed(2)}
--------------------------------------------------------------------------------

3. NOTAS E OBSERVAÇÕES OPERACIONAIS:
- Orçamento válido por 15 dias corridos a contar da data de emissão.
- A entrada mínima do Boleto Bancário (R$ ${proposal.boleto.downpayment_amount.toFixed(2)}) cobre 100% dos insumos e laboratórios consultados na base de dados para garantir o caixa do tratamento.
`.trim();

    navigator.clipboard.writeText(text);
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Print-Only CSS */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-proposta, #printable-proposta * {
            visibility: visible;
          }
          #printable-proposta {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}</style>

      {/* Top Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full w-fit">
            <Receipt className="w-3.5 h-3.5" />
            <span>Assistente de Propostas Comerciais & Condições de Pagamento</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">
            Gerador de Propostas (PIX, Cartão & Boleto)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Cálculo automatizado das modalidades com garantia de cobertura de 100% dos insumos do banco de dados.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleCopyProposalText}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors"
          >
            <Copy className="w-4 h-4 text-slate-500" />
            <span>{copiedNotification ? 'Copiado!' : 'Copiar Texto'}</span>
          </button>

          <button
            onClick={handlePrintProposal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-2xs transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir Proposta</span>
          </button>
        </div>
      </div>

      {/* Controls & Procedure Selector Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Patient & Procedures Selector */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-sky-600" />
            <span>1. Dados do Paciente e Procedimentos</span>
          </h2>

          {/* Patient Search & Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Buscar Paciente (Mín. 3 letras):
            </label>
            <input
              type="text"
              placeholder="Digite o nome (ex: Maria)..."
              value={patientSearch}
              onChange={(e) => setPatientSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 text-xs rounded-lg p-2 font-medium text-slate-800 focus:ring-2 focus:ring-sky-500 focus:outline-none"
            />

            <select
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 text-xs rounded-lg p-2 font-semibold text-slate-800"
            >
              <option value="ALL">👤 Todos os Pacientes (Geral)</option>
              {filteredPatients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Prontuário: {p.clinical_record_number || 'PR-2026'})
                </option>
              ))}
            </select>
          </div>

          {/* Procedure Checklist */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Procedimentos do Plano:
              </label>
              <div className="flex gap-2 text-[11px] font-medium text-sky-700">
                <button onClick={selectAllProcedures} className="hover:underline">
                  Marcar Todos
                </button>
                <span>·</span>
                <button onClick={deselectAllProcedures} className="hover:underline">
                  Limpar
                </button>
              </div>
            </div>

            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {procedures
                .filter((p) => selectedPatientId === 'ALL' || p.patient_id === selectedPatientId)
                .map((proc) => {
                  const isSelected = selectedProcIds.includes(proc.id);
                  return (
                    <div
                      key={proc.id}
                      onClick={() => toggleProcedure(proc.id)}
                      className={`p-2.5 rounded-lg border text-xs cursor-pointer flex items-center justify-between transition-all ${
                        isSelected
                          ? 'bg-sky-50/70 border-sky-300 font-semibold text-sky-900'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-sky-600 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span className="line-clamp-1">{proc.description}</span>
                      </div>
                      <span className="font-mono font-bold shrink-0">
                        R$ {formatCurrency(proc.final_amount || proc.amount)}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>

        {/* Middle Column: Payment Rates & Controls */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-sky-600" />
            <span>2. Ajuste de Taxas e Descontos</span>
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Desconto Comercial Global (%):
              </label>
              <input
                type="number"
                step="any"
                min={0}
                max={30}
                value={commercialDiscountPct}
                onChange={(e) => setCommercialDiscountPct(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg p-2 text-slate-800 font-bold"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Entrada Customizada Sinal (R$):
              </label>
              <input
                type="number"
                step="any"
                min={0}
                value={customDownpayment}
                onChange={(e) => setCustomDownpayment(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg p-2 text-slate-800 font-bold"
              />
              <span className="text-[11px] text-slate-500">
                Se for Boleto, a entrada mínima será automaticamente ajustada para R${' '}
                {formatCurrency(proposal.boleto.min_required_downpayment)} para cobrir 100% dos insumos.
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Parcelas Cartão:</label>
                <select
                  value={cardInstallments}
                  onChange={(e) => setCardInstallments(Number(e.target.value))}
                  className="w-full border border-slate-200 rounded-lg p-2 font-bold text-slate-800"
                >
                  {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
                    <option key={n} value={n}>
                      {n}x de R$ {formatCurrency(proposal.card.installment_amount || 0)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Parcelas Boleto:</label>
                <select
                  value={boletoInstallments}
                  onChange={(e) => setBoletoInstallments(Number(e.target.value))}
                  className="w-full border border-slate-200 rounded-lg p-2 font-bold text-slate-800"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n}x de R$ {formatCurrency(proposal.boleto.installment_amount || 0)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Database Cost Check Summary & Direct Insumo Breakdown */}
        <div className="bg-sky-50/60 border border-sky-100 rounded-xl p-5 space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-sky-800 uppercase tracking-wider mb-2">
              <ShieldCheck className="w-4 h-4 text-sky-600" />
              <span>Onde Vejo os Insumos / Próteses Exigidos à Vista?</span>
            </div>

            <div className="space-y-2 text-xs font-mono tabular-nums">
              <div className="flex justify-between text-slate-700 bg-white p-2 rounded border border-sky-100">
                <span className="font-sans font-semibold">📦 Insumos & Materiais:</span>
                <span className="font-bold text-slate-900">R$ {formatCurrency(proposal.total_materials_cost)}</span>
              </div>

              <div className="flex justify-between text-slate-700 bg-white p-2 rounded border border-sky-100">
                <span className="font-sans font-semibold">🦷 Laboratório / Próteses Ext.:</span>
                <span className="font-bold text-sky-900">R$ {formatCurrency(proposal.total_lab_cost)}</span>
              </div>

              <div className="flex justify-between text-sky-900 bg-sky-100/80 p-2.5 rounded border border-sky-200 font-bold text-sm">
                <span className="font-sans">Entrada Mínima Obrigatória (Piso):</span>
                <span>R$ {formatCurrency(proposal.total_direct_cost)}</span>
              </div>
            </div>
          </div>

          <div className="p-3 bg-white border border-sky-200 rounded-lg text-xs space-y-1">
            <div className="font-bold text-slate-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Garantia de Margem & Proteção de Caixa</span>
            </div>
            <p className="text-slate-600 leading-normal text-[11px]">
              Estes insumos são consultados em tempo real na tabela <code className="text-sky-800 bg-sky-50 px-1 py-0.5 rounded">procedure_cost_components</code> e exigidos 100% no ato da contratação.
            </p>
          </div>
        </div>
      </div>

      {/* Structured Output Section (Format strictly requested by prompt) */}
      <div
        className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-6"
        id="printable-proposta"
      >
        {/* Title Header */}
        <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded uppercase">
              Proposta Comercial Formal — HubClinic
            </span>
            <h2 className="text-lg font-bold text-slate-900 mt-1">
              Demonstrativo de Custos & Opções de Pagamento
            </h2>
            <div className="text-xs text-slate-500">
              Paciente: <strong className="text-slate-800">{proposal.patient_name}</strong> · Unidade:{' '}
              {activeClinic?.name || 'OdontoAlpha Centro'}
            </div>
          </div>

          <div className="text-right font-mono text-xs">
            <span className="text-slate-400 block text-[10px]">Validade do Orçamento:</span>
            <span className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              Até {proposal.valid_until_date} (15 dias)
            </span>
          </div>
        </div>

        {/* 1. Demonstrativo de Custos e Procedimentos */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <span>1. Demonstrativo de Custos e Procedimentos Selecionados</span>
          </h3>

          <table className="w-full text-left text-xs border border-slate-200">
            <thead>
              <tr className="bg-slate-100 text-slate-700 font-semibold font-sans">
                <th className="p-2.5">Procedimento</th>
                <th className="p-2.5">Especialidade</th>
                <th className="p-2.5 text-right">Valor Tabela Base</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
              {selectedProceduresList.map((proc) => (
                <tr key={proc.id}>
                  <td className="p-2.5 font-sans font-medium text-slate-900">{proc.description}</td>
                  <td className="p-2.5 font-sans text-slate-600">{proc.specialty || 'Geral'}</td>
                  <td className="p-2.5 text-right font-bold text-slate-900">
                    R$ {formatCurrency(proc.final_amount || proc.amount)}
                  </td>
                </tr>
              ))}

              {selectedProceduresList.length === 0 && (
                <tr>
                  <td colSpan={3} className="p-4 text-center font-sans text-slate-500">
                    Nenhum procedimento selecionado. Marque ao menos um procedimento acima.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot className="bg-slate-50 font-mono tabular-nums font-bold text-xs border-t border-slate-200">
              <tr>
                <td colSpan={2} className="p-2.5 font-sans text-slate-700">
                  Custo Total de Insumos e Materiais (Database):
                </td>
                <td className="p-2.5 text-right text-slate-900">
                  R$ {formatCurrency(proposal.total_materials_cost)}
                </td>
              </tr>
              <tr>
                <td colSpan={2} className="p-2.5 font-sans text-slate-700">
                  Custo de Laboratório Externalizado (Database):
                </td>
                <td className="p-2.5 text-right text-slate-900">
                  R$ {formatCurrency(proposal.total_lab_cost)}
                </td>
              </tr>
              {proposal.commercial_discount_amount > 0 && (
                <tr className="text-amber-700">
                  <td colSpan={2} className="p-2.5 font-sans">
                    Desconto Comercial Aprovado ({commercialDiscountPct}%):
                  </td>
                  <td className="p-2.5 text-right">
                    - R$ {formatCurrency(proposal.commercial_discount_amount)}
                  </td>
                </tr>
              )}
              <tr className="bg-sky-50 text-sky-900 text-sm">
                <td colSpan={2} className="p-3 font-sans font-extrabold">
                  VALOR TOTAL BRUTO DO TRATAMENTO:
                </td>
                <td className="p-3 text-right font-extrabold">
                  R$ {formatCurrency(proposal.final_gross_amount)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* DETALHAMENTO ITEM A ITEM DOS INSUMOS E LABORATÓRIOS (EXIGIDOS À VISTA / NA ENTRADA DO BOLETO) */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-600" />
              <span>
                Detalhamento dos Insumos & Laboratórios/Próteses (Consultados via Database)
              </span>
            </h3>
            <button
              onClick={() => setShowItemizedInsumos(!showItemizedInsumos)}
              className="text-xs font-semibold text-sky-700 hover:text-sky-900 flex items-center gap-1"
            >
              <span>{showItemizedInsumos ? 'Ocultar Detalhes' : 'Ver Detalhes Item a Item'}</span>
              {showItemizedInsumos ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {showItemizedInsumos && (
            <div className="border border-sky-200 rounded-xl overflow-hidden bg-sky-50/30 p-1">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-sky-100/80 text-sky-900 font-semibold font-sans">
                    <th className="p-2.5">Procedimento Relacionado</th>
                    <th className="p-2.5">Item / Insumo / Serviço de Laboratório</th>
                    <th className="p-2.5">Categoria</th>
                    <th className="p-2.5">Fonte / Fornecedor</th>
                    <th className="p-2.5 text-right">Custo Direto</th>
                    <th className="p-2.5 text-center">Exigência de Cobrança</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-100 font-mono tabular-nums bg-white">
                  {itemizedInsumosList.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                      <td className="p-2.5 font-sans font-medium text-slate-900">
                        {item.procedureName}
                      </td>
                      <td className="p-2.5 font-sans font-bold text-slate-800">
                        {item.itemName}
                      </td>
                      <td className="p-2.5 font-sans">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.category === 'LABORATORIOS'
                              ? 'bg-purple-100 text-purple-900 border border-purple-200'
                              : 'bg-blue-100 text-blue-900 border border-blue-200'
                          }`}
                        >
                          {item.category === 'LABORATORIOS' ? '🦷 LABORATÓRIO' : '📦 INSUMO/MATERIAL'}
                        </span>
                      </td>
                      <td className="p-2.5 font-sans text-slate-600">{item.source}</td>
                      <td className="p-2.5 font-bold text-slate-900 text-right">
                        R$ {formatCurrency(item.costValue)}
                      </td>
                      <td className="p-2.5 text-center font-sans">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          100% na Entrada / À Vista
                        </span>
                      </td>
                    </tr>
                  ))}

                  {itemizedInsumosList.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-4 text-center font-sans text-slate-500">
                        Nenhum insumo ou laboratório cadastrado para os procedimentos selecionados.
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot className="bg-sky-100/60 font-mono tabular-nums font-bold text-xs border-t border-sky-200">
                  <tr>
                    <td colSpan={4} className="p-2.5 font-sans text-sky-950 font-bold">
                      TOTAL DOS INSUMOS E LABORATÓRIOS (SOMA MÍNIMA DA ENTRADA DO BOLETO):
                    </td>
                    <td className="p-2.5 text-right text-sky-950 font-extrabold text-sm">
                      R$ {formatCurrency(proposal.total_direct_cost)}
                    </td>
                    <td className="p-2.5 text-center font-sans text-emerald-800 font-bold">
                      Garantia de Caixa
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        {/* 2. Quadro de Condições de Pagamento */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            2. Quadro de Condições de Pagamento
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse border border-slate-200">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-semibold font-sans border-b border-slate-200">
                  <th className="p-3">Modalidade</th>
                  <th className="p-3">Entrada Mínima</th>
                  <th className="p-3">Parcelamento Máximo</th>
                  <th className="p-3">Valor da Parcela</th>
                  <th className="p-3 text-right">Total Final com Taxas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                {/* Opção A: PIX / Dinheiro */}
                <tr className="hover:bg-emerald-50/30 transition-colors">
                  <td className="p-3 font-sans font-bold text-slate-900 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    PIX / Dinheiro (À Vista)
                  </td>
                  <td className="p-3 font-sans font-semibold text-emerald-800">
                    100% (R$ {formatCurrency(proposal.pix.total_final)})
                  </td>
                  <td className="p-3 font-sans text-slate-700">1x (à vista)</td>
                  <td className="p-3 font-bold text-slate-900">
                    R$ {formatCurrency(proposal.pix.total_final)}
                  </td>
                  <td className="p-3 text-right font-bold text-emerald-700">
                    R$ {formatCurrency(proposal.pix.total_final)}{' '}
                    <span className="text-[10px] text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded font-sans ml-1">
                      ({proposal.pix.discount_percentage}% desc)
                    </span>
                  </td>
                </tr>

                {/* Opção B: Cartão de Crédito */}
                <tr className="hover:bg-sky-50/30 transition-colors">
                  <td className="p-3 font-sans font-bold text-slate-900 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-sky-500"></span>
                    Cartão de Crédito
                  </td>
                  <td className="p-3 font-sans text-slate-800">
                    {proposal.card.downpayment_amount > 0
                      ? `R$ ${formatCurrency(proposal.card.downpayment_amount)}`
                      : 'Opcional (Entrada zero)'}
                  </td>
                  <td className="p-3 font-sans text-slate-700">
                    Até {proposal.card.installments}x sem juros
                  </td>
                  <td className="p-3 font-bold text-slate-900">
                    {proposal.card.installments}x de R${' '}
                    {formatCurrency(proposal.card.installment_amount)}
                  </td>
                  <td className="p-3 text-right font-bold text-slate-900">
                    R$ {formatCurrency(proposal.card.total_final)}
                  </td>
                </tr>

                {/* Opção C: Boleto Bancário */}
                <tr className="hover:bg-amber-50/30 transition-colors">
                  <td className="p-3 font-sans font-bold text-slate-900 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                    Boleto Bancário Parcelado
                  </td>
                  <td className="p-3 font-sans font-bold text-amber-800">
                    R$ {formatCurrency(proposal.boleto.downpayment_amount)}{' '}
                    <span className="text-[10px] text-amber-700 font-normal block">
                      (Cobre 100% dos insumos)
                    </span>
                  </td>
                  <td className="p-3 font-sans text-slate-700">
                    Até {proposal.boleto.installments}x (30 em 30 dias)
                  </td>
                  <td className="p-3 font-bold text-slate-900">
                    {proposal.boleto.installments}x de R${' '}
                    {formatCurrency(proposal.boleto.installment_amount)}
                  </td>
                  <td className="p-3 text-right font-bold text-slate-900">
                    R$ {formatCurrency(proposal.boleto.total_final)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 3. Notas e Observações Operacionais */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
          <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
            <Info className="w-4 h-4 text-sky-600" />
            <span>3. Notas e Observações Operacionais</span>
          </h3>

          <ul className="space-y-1.5 text-slate-700 list-disc pl-5 leading-normal">
            <li>
              <strong>Validade da Proposta:</strong> Este documento possui validade de{' '}
              <strong>15 dias corridos</strong> (até {proposal.valid_until_date}) a contar da data de emissão.
            </li>
            <li>
              <strong>Justificativa da Entrada no Boleto Bancário:</strong> A entrada mínima de{' '}
              <strong>R$ {formatCurrency(proposal.boleto.downpayment_amount)}</strong> foi calculada diretamente pela consulta à base de dados para cobrir{' '}
              <strong>100% do custo direto de materiais de consumo (R$ {formatCurrency(proposal.total_materials_cost)})</strong> e{' '}
              <strong>laboratório de prótese/alinhador (R$ {formatCurrency(proposal.total_lab_cost)})</strong>, assegurando que o caixa do tratamento permaneça positivo durante toda a execução clínica.
            </li>
            <li>
              <strong>Vencimento dos Boletos:</strong> A 1ª parcela restante do boleto bancário vence exatamente em{' '}
              <strong>30 dias</strong> após a quitação do valor de entrada.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

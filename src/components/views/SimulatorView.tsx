import React, { useState, useEffect } from 'react';
import { useBudget } from '../../context/BudgetContext';
import { generateInstallmentScenarios } from '../../utils/financialEngine';
import {
  Calculator,
  AlertCircle,
  CheckCircle2,
  Sliders,
  DollarSign,
  TrendingUp,
  ShieldCheck,
  Calendar,
  Layers,
  ArrowRight,
  Info,
  Edit3,
  RefreshCw,
  CreditCard,
  Banknote,
  QrCode,
  Building,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface SimulatorViewProps {
  initialProcedureId?: string;
}

export const SimulatorView: React.FC<SimulatorViewProps> = ({ initialProcedureId }) => {
  const { procedures, patients, activeGeneralParams, getProcedureCostComponents, getProcedureFinancialResult, syncClinicorpBudgets } = useBudget();

  const [selectedProcedureId, setSelectedProcedureId] = useState<string>(
    initialProcedureId || procedures[0]?.id || ''
  );
  const [selectedPatientId, setSelectedPatientId] = useState<string>('ALL');

  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const selectedProcedure = procedures.find((p) => p.id === selectedProcedureId) || procedures[0];

  const defaultPrice = selectedProcedure
    ? selectedProcedure.final_amount > 0
      ? selectedProcedure.final_amount
      : selectedProcedure.amount
    : 1000;

  const [simulatedPrice, setSimulatedPrice] = useState<number>(defaultPrice);
  const [downpayment, setDownpayment] = useState<number>(Math.round(defaultPrice * 0.2));
  const [selectedInstallmentCount, setSelectedInstallmentCount] = useState<number>(6);

  // Formulário de Custos Manuais / Omissão de Dados do Clinicorp
  const [showCostForm, setShowCostForm] = useState<boolean>(false);
  const [manualMaterials, setManualMaterials] = useState<number>(150);
  const [manualLab, setManualLab] = useState<number>(300);
  const [manualTaxRate, setManualTaxRate] = useState<number>(activeGeneralParams.impostos_pj_rate || 6.0);
  const [manualCommissionRate, setManualCommissionRate] = useState<number>(30.0);
  const [manualChairHours, setManualChairHours] = useState<number>(1.0);

  // Update defaults when procedure selection changes
  const handleProcedureChange = (id: string) => {
    setSelectedProcedureId(id);
    const proc = procedures.find((p) => p.id === id);
    if (proc) {
      const pVal = proc.final_amount > 0 ? proc.final_amount : proc.amount;
      setSimulatedPrice(pVal);
      setDownpayment(Math.round(pVal * 0.2));

      // Load DB components if available
      const comps = getProcedureCostComponents(id);
      let mat = 0;
      let lab = 0;
      comps.forEach((c) => {
        if (c.category === 'MATERIAIS') mat += c.calc_type === 'UNIT_QTY' ? (c.value || 0) * (c.unit_cost || 0) : c.value;
        if (c.category === 'LABORATORIOS') lab += c.value;
      });
      if (mat > 0) setManualMaterials(mat);
      if (lab > 0) setManualLab(lab);
    }
  };

  useEffect(() => {
    if (selectedProcedure) {
      const comps = getProcedureCostComponents(selectedProcedure.id);
      let mat = 0;
      let lab = 0;
      comps.forEach((c) => {
        if (c.category === 'MATERIAIS') mat += c.calc_type === 'UNIT_QTY' ? (c.value || 0) * (c.unit_cost || 0) : c.value;
        if (c.category === 'LABORATORIOS') lab += c.value;
      });
      if (mat > 0) setManualMaterials(mat);
      if (lab > 0) setManualLab(lab);
    }
  }, [selectedProcedureId]);

  if (!selectedProcedure) {
    return (
      <div className="p-8 text-center text-slate-500">
        Nenhum orçamento/procedimento do Clinicorp encontrado para simulação.
      </div>
    );
  }

  // Calculate Motor Financeiro (com suporte a dados manuais caso faltem no DB)
  const baseMotorResult = getProcedureFinancialResult(selectedProcedure.id, simulatedPrice);

  // Se o usuário preencheu o formulário manual ou ajustou custos, criamos um resultado recalculado
  const taxCost = (simulatedPrice * manualTaxRate) / 100;
  const laborCost = (simulatedPrice * manualCommissionRate) / 100;
  const operationalCost = manualChairHours * activeGeneralParams.chair_hour_rate;
  const financialRiskCost = simulatedPrice * 0.02; // 2% risco

  const totalEstimatedCost =
    taxCost + laborCost + manualMaterials + manualLab + operationalCost + financialRiskCost;
  const contributionMarginAmount = simulatedPrice - (taxCost + laborCost + manualMaterials + manualLab + financialRiskCost);
  const contributionMarginPercentage = simulatedPrice > 0 ? (contributionMarginAmount / simulatedPrice) * 100 : 0;
  const projectedNetProfit = contributionMarginAmount - operationalCost;

  // Ponto de Retorno (Break-even / Preço Mínimo de Equilíbrio)
  const directCostsNoTax = laborCost + manualMaterials + manualLab + operationalCost + financialRiskCost;
  const taxDec = manualTaxRate / 100;
  const targetMarginDec = (activeGeneralParams.target_contribution_margin || 35) / 100;
  const divisor = 1 - taxDec - targetMarginDec;
  const calculatedMinPrice = divisor > 0 ? directCostsNoTax / divisor : directCostsNoTax * 1.4;

  const motorResult = baseMotorResult
    ? {
        ...baseMotorResult,
        total_estimated_cost: totalEstimatedCost,
        contribution_margin_amount: contributionMarginAmount,
        contribution_margin_percentage: contributionMarginPercentage,
        projected_net_profit: projectedNetProfit,
        minimum_sales_price: calculatedMinPrice,
        materials_cost: manualMaterials,
        lab_third_party_cost: manualLab,
      }
    : null;

  if (!motorResult) return null;

  // Generate 1x to 24x scenario matrix
  const scenarios = generateInstallmentScenarios(
    simulatedPrice,
    downpayment,
    motorResult,
    activeGeneralParams
  );

  const currentScenario = scenarios.find((s) => s.installments === selectedInstallmentCount) || scenarios[5];

  // Chart data
  const chartData = scenarios.map((s) => ({
    parcelas: `${s.installments}x`,
    MargemPct: Math.round(s.effective_margin_percentage),
    GiroRequerido: Math.round(s.working_capital_required),
    RecebidoLiquido: Math.round(s.net_received_amount),
  }));

  const isPriceBelowMin = simulatedPrice < motorResult.minimum_sales_price;

  // Parcelas calculadas para PIX e Cartão (para exibição rápida)
  const pixPrice = simulatedPrice * (1 - (activeGeneralParams.taxa_pix_discount || 5.0) / 100);
  const card12xPrice = simulatedPrice;
  const card12xParcela = card12xPrice / 12;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full w-fit">
              <Calculator className="w-3.5 h-3.5" />
              <span>Orçamento Clinicorp & Motor Financeiro Autoritativo</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900 mt-1">
              Simulador de Orçamento, Ponto de Retorno e Formas de Pagamento
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Puxe dados do Clinicorp, preencha custos ausentes e simule à vista (PIX) e parcelado (Cartão/Boleto).
            </p>
          </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Paciente & Orçamento em Aberto (Clinicorp):
                </label>
                <button
                  onClick={() => {
                    syncClinicorpBudgets();
                    setSyncMessage('✨ Orçamentos sincronizados da base Clinicorp!');
                    setTimeout(() => setSyncMessage(null), 3000);
                  }}
                  className="text-[11px] font-bold text-sky-700 hover:text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2 py-0.5 rounded transition-colors flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Sincronizar Base</span>
                </button>
              </div>

              {syncMessage && (
                <div className="text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-200 p-1.5 rounded font-semibold mb-2">
                  {syncMessage}
                </div>
              )}

              <select
                value={selectedProcedureId}
                onChange={(e) => {
                  const procId = e.target.value;
                  handleProcedureChange(procId);
                  const proc = procedures.find((p) => p.id === procId);
                  if (proc && proc.patient_id) {
                    setSelectedPatientId(proc.patient_id);
                  }
                }}
                className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-xs font-semibold rounded-lg p-2.5 focus:ring-2 focus:ring-sky-500 focus:outline-none"
              >
                {procedures.map((p) => {
                  const pat = patients.find(
                    (pt) =>
                      pt.id === p.patient_id ||
                      String(pt.external_id) === String(p.patient_id) ||
                      String(pt.clinical_record_number) === String(p.patient_id)
                  );
                  const patName = pat
                    ? `${pat.name} (Pront.: ${pat.clinical_record_number || pat.external_id || '2286'})`
                    : 'Paciente Geral';
                  return (
                    <option key={p.id} value={p.id}>
                      {patName} — {p.description} (R${' '}
                      {(p.final_amount || p.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })})
                    </option>
                  );
                })}
              </select>
            </div>
        </div>
      </div>

      {/* Botão para abrir Formulário de Inclusão de Custos Ausentes */}
      <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
            <Edit3 className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs font-bold text-sky-900">Faltam dados de custos no Clinicorp?</h2>
            <p className="text-[11px] text-sky-700">
              Utilize o formulário abaixo para incluir insumos, laboratório (prótese), impostos e comissões manualmente.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowCostForm(!showCostForm)}
          className="px-4 py-2 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 rounded-lg shadow-2xs transition-colors shrink-0"
        >
          {showCostForm ? 'Ocultar Formulário de Custos' : '⚙️ Incluir / Ajustar Custos Manualmente'}
        </button>
      </div>

      {/* Formulário de Inclusão de Custos (Caso faltem dados) */}
      {showCostForm && (
        <div className="bg-white border border-sky-300 rounded-xl p-5 shadow-sm space-y-4 animate-fade-in">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-600" />
              <span>Formulário de Inclusão e Rateio de Custos Diretos</span>
            </h3>
            <span className="text-[10px] bg-sky-100 text-sky-800 font-bold px-2 py-0.5 rounded">
              Modo Edição de Custos
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                📦 Insumos / Materiais (R$):
              </label>
              <input
                type="number"
                step="any"
                value={manualMaterials}
                onChange={(e) => setManualMaterials(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg p-2 font-mono font-bold text-slate-800"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                🦷 Prótese / Lab. (R$):
              </label>
              <input
                type="number"
                step="any"
                value={manualLab}
                onChange={(e) => setManualLab(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg p-2 font-mono font-bold text-slate-800"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                💸 Impostos PJ (%):
              </label>
              <input
                type="number"
                step="any"
                value={manualTaxRate}
                onChange={(e) => setManualTaxRate(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg p-2 font-mono font-bold text-slate-800"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                👨‍⚕️ Comissão Profissional (%):
              </label>
              <input
                type="number"
                step="any"
                value={manualCommissionRate}
                onChange={(e) => setManualCommissionRate(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg p-2 font-mono font-bold text-slate-800"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                ⏱️ Horas-Cadeira (h):
              </label>
              <input
                type="number"
                step="any"
                value={manualChairHours}
                onChange={(e) => setManualChairHours(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg p-2 font-mono font-bold text-slate-800"
              />
            </div>
          </div>
        </div>
      )}

      {/* Control Sliders & Real-Time Price Adjustment */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
        <h2 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Sliders className="w-4 h-4 text-sky-600" />
          <span>Parâmetros de Simulação do Orçamento</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Slider 1: Preço Comercial */}
          <div className="space-y-2 bg-slate-50 p-4 rounded-lg border border-slate-200">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-700">Preço do Orçamento (Clinicorp)</span>
              <span className="font-bold text-sky-800 text-sm tabular-nums">
                R$ {simulatedPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <input
              type="range"
              min={Math.round(motorResult.minimum_sales_price * 0.5)}
              max={Math.round(motorResult.minimum_sales_price * 3.0)}
              step={10}
              value={simulatedPrice}
              onChange={(e) => setSimulatedPrice(Number(e.target.value))}
              className="w-full accent-sky-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Ponto de Retorno (Mín): R$ {Math.round(motorResult.minimum_sales_price)}</span>
              <span>Tabela: R$ {selectedProcedure.amount}</span>
            </div>
          </div>

          {/* Slider 2: Entrada R$ */}
          <div className="space-y-2 bg-slate-50 p-4 rounded-lg border border-slate-200">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-700">Entrada / Sinal Recomendado</span>
              <span className="font-bold text-emerald-800 text-sm tabular-nums">
                R$ {downpayment.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={simulatedPrice}
              step={20}
              value={downpayment}
              onChange={(e) => setDownpayment(Number(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Insumos + Lab: R$ {Math.round(motorResult.materials_cost + motorResult.lab_third_party_cost)}</span>
              <span>
                {simulatedPrice > 0 ? ((downpayment / simulatedPrice) * 100).toFixed(0) : 0}% do total
              </span>
            </div>
          </div>

          {/* Slider 3: Parcelas */}
          <div className="space-y-2 bg-slate-50 p-4 rounded-lg border border-slate-200">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-700">Número de Parcelas (Cartão/Boleto)</span>
              <span className="font-bold text-indigo-800 text-sm tabular-nums">
                {selectedInstallmentCount}x de R$ {currentScenario?.installment_amount.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={24}
              step={1}
              value={selectedInstallmentCount}
              onChange={(e) => setSelectedInstallmentCount(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>1x (À vista)</span>
              <span>Máx Rec: {motorResult.max_recommended_installments}x</span>
            </div>
          </div>
        </div>
      </div>

      {/* 7 Métricas Principais + Ponto de Retorno (Break-even) */}
      <div className="space-y-2">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Indicadores do Motor Financeiro & Ponto de Retorno (Break-even)</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Ponto de Retorno Card */}
          <div className="bg-sky-900 text-white rounded-xl p-4 shadow-sm border border-sky-800">
            <span className="text-[11px] font-semibold text-sky-300 uppercase tracking-wider block">
              🎯 Ponto de Retorno (Break-even)
            </span>
            <div className="text-2xl font-extrabold mt-1 tabular-nums">
              R$ {motorResult.minimum_sales_price.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-sky-200 mt-1">
              Faturamento mínimo para cobrir todos os custos diretos e fixos rateados.
            </div>
          </div>

          {/* Custo Total */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
              1. Custo Total do Orçamento
            </span>
            <div className="text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
              R$ {motorResult.total_estimated_cost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Insumos + Lab + Impostos + Comissão + Hora-Cadeira
            </div>
          </div>

          {/* Margem de Contribuição */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
              2. Margem de Contribuição
            </span>
            <div className="text-xl font-extrabold text-emerald-700 mt-1 tabular-nums flex items-baseline gap-2">
              <span>R$ {motorResult.contribution_margin_amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                {motorResult.contribution_margin_percentage.toFixed(1)}%
              </span>
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Lucro Gerencial: <strong>R$ {motorResult.projected_net_profit.toFixed(2)}</strong>
            </div>
          </div>

          {/* Capital de Giro */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
              7. Capital de Giro Requerido
            </span>
            <div className="text-xl font-extrabold text-sky-800 mt-1 tabular-nums">
              R$ {motorResult.estimated_working_capital_needed.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Descasamento entre insumos iniciais e recebíveis
            </div>
          </div>
        </div>
      </div>

      {/* Cálculos de Parcelas, À Vista (PIX) e Cartão */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Opção À Vista (PIX) */}
        <div className="bg-white border border-emerald-200 rounded-xl p-5 shadow-2xs space-y-3 bg-emerald-50/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
              <QrCode className="w-4 h-4 text-emerald-600" />
              <span>À Vista (PIX / Dinheiro)</span>
            </span>
            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
              -{activeGeneralParams.taxa_pix_discount || 5.0}% Desconto
            </span>
          </div>

          <div className="space-y-1 font-mono tabular-nums">
            <div className="text-2xl font-extrabold text-emerald-900">
              R$ {pixPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-600 font-sans">
              Quitação única no ato com abatimento da taxa de maquininha.
            </div>
          </div>
        </div>

        {/* Opção Cartão de Crédito */}
        <div className="bg-white border border-sky-200 rounded-xl p-5 shadow-2xs space-y-3 bg-sky-50/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-sky-900 flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-sky-600" />
              <span>Cartão de Crédito (12x)</span>
            </span>
            <span className="text-[10px] font-bold text-sky-800 bg-sky-100 px-2 py-0.5 rounded">
              Sem Juros Paciente
            </span>
          </div>

          <div className="space-y-1 font-mono tabular-nums">
            <div className="text-2xl font-extrabold text-sky-900">
              12x de R$ {card12xParcela.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-600 font-sans">
              Total parcelado: R$ {simulatedPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </div>
          </div>
        </div>

        {/* Opção Boleto Bancário */}
        <div className="bg-white border border-amber-200 rounded-xl p-5 shadow-2xs space-y-3 bg-amber-50/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
              <Banknote className="w-4 h-4 text-amber-600" />
              <span>Boleto Bancário (6x)</span>
            </span>
            <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
              Entrada = 100% Insumos
            </span>
          </div>

          <div className="space-y-1 font-mono tabular-nums">
            <div className="text-2xl font-extrabold text-amber-900">
              Entrada + 5x
            </div>
            <div className="text-[11px] text-slate-600 font-sans">
              Entrada mínima obrigatória: R$ {(motorResult.materials_cost + motorResult.lab_third_party_cost).toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      {/* Matriz Completa 1x a 24x */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Matriz Completa de Cenários de Parcelamento (1x a 24x)
            </h2>
            <p className="text-xs text-slate-500">
              Análise de impacto no recebimento líquido e margem efetiva por quantidade de parcelas
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="p-2.5">Plano</th>
                <th className="p-2.5">Valor da Parcela</th>
                <th className="p-2.5">Taxa Maquininha</th>
                <th className="p-2.5">Custo da Taxa</th>
                <th className="p-2.5">Recebido Líquido</th>
                <th className="p-2.5">Margem Efetiva %</th>
                <th className="p-2.5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
              {scenarios.map((s) => {
                const isSelected = s.installments === selectedInstallmentCount;
                return (
                  <tr
                    key={s.installments}
                    onClick={() => setSelectedInstallmentCount(s.installments)}
                    className={`hover:bg-slate-50 transition-colors cursor-pointer ${
                      isSelected ? 'bg-sky-50/70 font-semibold text-sky-900' : ''
                    }`}
                  >
                    <td className="p-2.5 font-sans font-medium text-slate-900">
                      {s.installments}x {s.installments === 1 ? '(À vista)' : ''}
                    </td>
                    <td className="p-2.5 text-slate-800">
                      R$ {s.installment_amount.toFixed(2)}
                    </td>
                    <td className="p-2.5 text-slate-600">{s.card_fee_percentage.toFixed(2)}%</td>
                    <td className="p-2.5 text-amber-700">R$ {s.card_fee_amount.toFixed(2)}</td>
                    <td className="p-2.5 font-bold text-slate-900">
                      R$ {s.net_received_amount.toFixed(2)}
                    </td>
                    <td className="p-2.5">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${
                          s.effective_margin_percentage >= 35
                            ? 'bg-emerald-100 text-emerald-800'
                            : s.effective_margin_percentage >= 20
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {s.effective_margin_percentage.toFixed(1)}%
                      </span>
                    </td>
                    <td className="p-2.5 text-center font-sans">
                      {s.is_viable ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Viável
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-red-700 font-semibold bg-red-50 px-2 py-0.5 rounded">
                          <AlertCircle className="w-3 h-3 text-red-600" />
                          Inviável
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

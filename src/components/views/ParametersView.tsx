import React, { useState } from 'react';
import { useBudget } from '../../context/BudgetContext';
import { SlidersHorizontal, Calculator, Building, DollarSign, Save, ShieldCheck } from 'lucide-react';

export const ParametersView: React.FC = () => {
  const {
    activeClinicId,
    activeClinic,
    activeGeneralParams,
    activeMonthlyFinancial,
    updateClinicGeneralParams,
    updateMonthlyFinancials,
  } = useBudget();

  const [impostosPj, setImpostosPj] = useState<number>(activeGeneralParams.impostos_pj_rate);
  const [fee1x, setFee1x] = useState<number>(activeGeneralParams.card_gateway_fee_1x);
  const [fee12x, setFee12x] = useState<number>(activeGeneralParams.card_gateway_fee_12x);
  const [chairs, setChairs] = useState<number>(activeGeneralParams.total_chair_count);
  const [hoursPerMonth, setHoursPerMonth] = useState<number>(
    activeGeneralParams.operational_hours_per_month
  );
  const [fixedCosts, setFixedCosts] = useState<number>(activeGeneralParams.fixed_monthly_costs);
  const [targetMargin, setTargetMargin] = useState<number>(
    activeGeneralParams.target_contribution_margin
  );
  const [minInstallment, setMinInstallment] = useState<number>(
    activeGeneralParams.default_min_installment_value
  );

  const [capitalDeGiro, setCapitalDeGiro] = useState<number>(
    activeMonthlyFinancial?.capital_de_giro || 65000
  );
  const [saldoContaCorrente, setSaldoContaCorrente] = useState<number>(
    activeMonthlyFinancial?.saldo_conta_corrente || 88500
  );

  const [savedSuccess, setSavedSuccess] = useState(false);

  // Auto-calculated chair hour rate
  const totalHours = (chairs || 1) * (hoursPerMonth || 160);
  const calculatedChairHourRate = totalHours > 0 ? fixedCosts / totalHours : 0;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeClinicId === 'ALL') return;

    updateClinicGeneralParams(activeClinicId, {
      impostos_pj_rate: impostosPj,
      card_gateway_fee_1x: fee1x,
      card_gateway_fee_12x: fee12x,
      total_chair_count: chairs,
      operational_hours_per_month: hoursPerMonth,
      fixed_monthly_costs: fixedCosts,
      target_contribution_margin: targetMargin,
      default_min_installment_value: minInstallment,
      chair_hour_rate: calculatedChairHourRate,
    });

    if (activeMonthlyFinancial) {
      updateMonthlyFinancials(activeMonthlyFinancial.id, {
        capital_de_giro: capitalDeGiro,
        saldo_conta_corrente: saldoContaCorrente,
      });
    }

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full w-fit">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Parâmetros Financeiros, Tributários e Hora-Cadeira</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">
            Configuração de Alíquotas e Custo Operacional
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Defina o custo fixo por hora de cadeira, impostos, margem alvo e taxa de cartão.
          </p>
        </div>

        {savedSuccess && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-800 bg-emerald-100 rounded-lg animate-fade-in">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Parâmetros Salvos!</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: Hora-Cadeira Calculator */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Calculator className="w-4 h-4 text-sky-600" />
            <span>Calculadora Autoritativa do Custo Hora-Cadeira</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Custo Fixo Mensal Total (R$):</label>
              <input
                type="number"
                step="any"
                value={fixedCosts}
                onChange={(e) => setFixedCosts(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg p-2 text-slate-800 font-mono font-bold"
              />
              <span className="text-[11px] text-slate-500">Aluguel, luz, recepção, TI</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Qtd. de Cadeiras Operacionais:</label>
              <input
                type="number"
                value={chairs}
                onChange={(e) => setChairs(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg p-2 text-slate-800 font-mono font-bold"
              />
              <span className="text-[11px] text-slate-500">Consultórios na unidade</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Horas Operacionais / Mês / Cadeira:</label>
              <input
                type="number"
                value={hoursPerMonth}
                onChange={(e) => setHoursPerMonth(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg p-2 text-slate-800 font-mono font-bold"
              />
              <span className="text-[11px] text-slate-500">Ex: 160h (8h/dia x 20 dias)</span>
            </div>

            <div className="bg-sky-50 border border-sky-100 p-3 rounded-lg flex flex-col justify-between">
              <span className="text-[11px] font-bold text-sky-800 uppercase tracking-wider">
                Custo Calculado Hora-Cadeira
              </span>
              <div className="text-2xl font-extrabold text-sky-900 tabular-nums">
                R$ {calculatedChairHourRate.toFixed(2)} / hora
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Financial & Tax Rates */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-emerald-600" />
            <span>Alíquotas Tributárias & Cartão de Crédito</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Imposto PJ Simples Nacional (%):</label>
              <input
                type="number"
                step="any"
                value={impostosPj}
                onChange={(e) => setImpostosPj(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg p-2 text-slate-800 font-mono font-bold"
              />
              <span className="text-[11px] text-slate-500">Incidência direta na nota fiscal</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Taxa Maquininha 1x (% À vista):</label>
              <input
                type="number"
                step="any"
                value={fee1x}
                onChange={(e) => setFee1x(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg p-2 text-slate-800 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Taxa Maquininha 12x (%):</label>
              <input
                type="number"
                step="any"
                value={fee12x}
                onChange={(e) => setFee12x(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg p-2 text-slate-800 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Margem de Alvo Mínima (%):</label>
              <input
                type="number"
                step="any"
                value={targetMargin}
                onChange={(e) => setTargetMargin(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg p-2 text-slate-800 font-mono font-bold"
              />
              <span className="text-[11px] text-slate-500">Usada para calcular Preço Mínimo</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Valor Mínimo por Parcela (R$):</label>
              <input
                type="number"
                step="any"
                value={minInstallment}
                onChange={(e) => setMinInstallment(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg p-2 text-slate-800 font-mono font-bold"
              />
              <span className="text-[11px] text-slate-500">Restrição do parcelamento comercial</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Capital de Giro Atual (R$):</label>
              <input
                type="number"
                step="any"
                value={capitalDeGiro}
                onChange={(e) => setCapitalDeGiro(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg p-2 text-slate-800 font-mono font-bold"
              />
              <span className="text-[11px] text-slate-500">Obtido de monthly_financials</span>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={activeClinicId === 'ALL'}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-xl shadow-2xs transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              <span>Salvar Parâmetros da Unidade</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

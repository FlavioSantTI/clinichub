import React from 'react';
import { useBudget } from '../../context/BudgetContext';
import {
  TrendingUp,
  DollarSign,
  PieChart as PieChartIcon,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Building2,
  ArrowUpRight,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

export const DashboardView: React.FC<{ onSelectProcedureForSimulator: (id: string) => void }> = ({
  onSelectProcedureForSimulator,
}) => {
  const { procedures, activeClinic, activeClinicId, getProcedureFinancialResult } = useBudget();

  // Calculate overall metrics
  const results = procedures.map((p) => getProcedureFinancialResult(p.id)).filter(Boolean);

  const totalProcedures = results.length;
  const avgMarginPercentage =
    totalProcedures > 0
      ? results.reduce((acc, r) => acc + (r?.contribution_margin_percentage || 0), 0) / totalProcedures
      : 0;

  const totalWorkingCapitalNeeded = results.reduce(
    (acc, r) => acc + (r?.estimated_working_capital_needed || 0),
    0
  );

  const avgMinPrice =
    totalProcedures > 0
      ? results.reduce((acc, r) => acc + (r?.minimum_sales_price || 0), 0) / totalProcedures
      : 0;

  const unvalidatedResults = results.filter((r) => r && !r.is_validated);

  // Prepare chart data for procedure cost comparison
  const chartData = results.map((r) => ({
    name: r?.procedure_description ? r.procedure_description.substring(0, 20) + '...' : '',
    fullName: r?.procedure_description,
    CustoTotal: Math.round(r?.total_estimated_cost || 0),
    Margem: Math.round(r?.contribution_margin_amount || 0),
    PrecoMinimo: Math.round(r?.minimum_sales_price || 0),
    PrecoComercial: Math.round(r?.commercial_amount || 0),
  }));

  const COLORS = ['#0284C7', '#0284C7', '#0369A1', '#075985', '#0C4A6E'];

  return (
    <div className="space-y-6">
      {/* Top Banner / Context */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full w-fit">
            <Building2 className="w-3.5 h-3.5" />
            <span>
              {activeClinicId === 'ALL'
                ? 'Visão Consolidada de Toda a Rede'
                : activeClinic?.name || 'Unidade Ativa'}
            </span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">
            Painel de Gestão e Margem de Contribuição
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Composição de custos diretos, resultado gerencial e preços mínimos ajustados ao PRD v0.3.
          </p>
        </div>

        {unvalidatedResults.length > 0 && (
          <div className="flex items-center gap-3 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-xs">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <div className="font-bold">{unvalidatedResults.length} procedimento(s) com alertas</div>
              <div className="text-[11px] text-amber-700">Parâmetros pendentes de validação fiscal ou insumos.</div>
            </div>
          </div>
        )}
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Margem Média de Contribuição</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
            {avgMarginPercentage.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            <span className="text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded">Saudável</span>
            <span>alvo recomendado: &gt; 35%</span>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Capital de Giro Total Requerido</span>
            <DollarSign className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
            R$ {totalWorkingCapitalNeeded.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Necessidade para cobrir desembolsos iniciais
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Preço Mínimo Médio Recomendado</span>
            <PieChartIcon className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
            R$ {avgMinPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Preço de equilíbrio com margem protegida
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Procedimentos Catalogados</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums">
            {totalProcedures} <span className="text-xs text-slate-500 font-normal">procedimentos</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            {totalProcedures - unvalidatedResults.length} 100% validados
          </div>
        </div>
      </div>

      {/* Main Chart Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recharts Column */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Comparativo: Custo Total vs. Margem de Contribuição por Procedimento
              </h2>
              <p className="text-xs text-slate-500">Valores apurados em Reais (R$)</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-sky-600"></span>
                <span className="text-slate-600 font-medium">Custo Total</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-500"></span>
                <span className="text-slate-600 font-medium">Margem</span>
              </div>
            </div>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  tickFormatter={(val) => `R$${val}`}
                />
                <Tooltip
                  formatter={(val: any) => [`R$ ${Number(val).toLocaleString('pt-BR')}`, '']}
                  labelFormatter={(label, payload) => payload[0]?.payload?.fullName || label}
                  contentStyle={{ backgroundColor: '#0F172A', color: '#fff', borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="CustoTotal" fill="#0284C7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Margem" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Procedures Quick Selector List */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 mb-1">Procedimentos & Simulação Rápida</h2>
            <p className="text-xs text-slate-500 mb-3">Clique em um procedimento para testar no Motor Financeiro</p>

            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {results.map((r) => {
                if (!r) return null;
                const isWarning = r.commercial_amount < r.minimum_sales_price;
                return (
                  <div
                    key={r.procedure_id}
                    onClick={() => onSelectProcedureForSimulator(r.procedure_id)}
                    className="p-2.5 rounded-lg border border-slate-200 hover:border-sky-300 hover:bg-sky-50/50 transition-all cursor-pointer group flex items-center justify-between"
                  >
                    <div className="space-y-0.5">
                      <div className="text-xs font-semibold text-slate-800 group-hover:text-sky-900 line-clamp-1">
                        {r.procedure_description}
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-2">
                        <span>Preço: <strong className="text-slate-700">R$ {r.commercial_amount.toLocaleString('pt-BR')}</strong></span>
                        <span>·</span>
                        <span>Margem: <strong className={r.contribution_margin_percentage >= 35 ? 'text-emerald-700' : 'text-amber-700'}>{r.contribution_margin_percentage.toFixed(0)}%</strong></span>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-sky-600 transition-colors shrink-0" />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

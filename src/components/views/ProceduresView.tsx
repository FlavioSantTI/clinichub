import React, { useState } from 'react';
import { useBudget } from '../../context/BudgetContext';
import { DbProcedure } from '../../types/database';
import { CostCategory, CostCalculationType, CostOrigin, ProcedureCostComponent } from '../../types/budget';
import {
  Stethoscope,
  Plus,
  Edit2,
  Trash2,
  Layers,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  X,
  Info,
  DollarSign,
  Tag,
  Clock,
  Shield,
  HelpCircle,
} from 'lucide-react';

export const ProceduresView: React.FC = () => {
  const {
    procedures,
    costComponents,
    catalog,
    addProcedure,
    updateProcedure,
    addProcedureCostComponent,
    updateProcedureCostComponent,
    deleteProcedureCostComponent,
    getProcedureFinancialResult,
    getProcedureCostComponents,
  } = useBudget();

  const [selectedProcedureForEdit, setSelectedProcedureForEdit] = useState<DbProcedure | null>(null);
  const [isNewProcedureModalOpen, setIsNewProcedureModalOpen] = useState(false);

  // Form state for creating procedure
  const [newDesc, setNewDesc] = useState('');
  const [newAmount, setNewAmount] = useState<number>(300);
  const [newSpecialty, setNewSpecialty] = useState('Dentística');
  const [newDentist, setNewDentist] = useState('Dra. Camila Prado');

  // Form state for adding cost component
  const [compName, setCompName] = useState('');
  const [compCategory, setCompCategory] = useState<CostCategory>('MATERIAIS');
  const [compCalcType, setCompCalcType] = useState<CostCalculationType>('FIXED');
  const [compValue, setCompValue] = useState<number>(10);
  const [compUnitCost, setCompUnitCost] = useState<number>(10);
  const [compOrigin, setCompOrigin] = useState<CostOrigin>('ESTIMATED');
  const [compSource, setCompSource] = useState('Fornecedor Interno');
  const [selectedCatalogId, setSelectedCatalogId] = useState<string>('');

  const handleCreateProcedure = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDesc.trim()) return;

    addProcedure({
      tenant_id: '11111111-1111-1111-1111-111111111111',
      description: newDesc,
      amount: newAmount,
      final_amount: newAmount,
      specialty: newSpecialty,
      dentist_name: newDentist,
      is_executed: false,
    });

    setNewDesc('');
    setIsNewProcedureModalOpen(false);
  };

  const handleSelectCatalogItem = (catId: string) => {
    setSelectedCatalogId(catId);
    const item = catalog.find((c) => c.id === catId);
    if (item) {
      setCompName(item.name);
      setCompCategory(item.category);
      setCompCalcType('UNIT_QTY');
      setCompValue(1);
      setCompUnitCost(item.unit_cost);
      if (item.supplier) setCompSource(item.supplier);
    }
  };

  const handleAddCostComponent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProcedureForEdit || !compName.trim()) return;

    addProcedureCostComponent(
      {
        procedure_id: selectedProcedureForEdit.id,
        catalog_item_id: selectedCatalogId || undefined,
        name: compName,
        category: compCategory,
        calc_type: compCalcType,
        value: compValue,
        unit_cost: compCalcType === 'UNIT_QTY' ? compUnitCost : undefined,
        origin: compOrigin,
        source: compSource || 'Tabela Padrão',
        responsible_user: 'Gestor Financeiro',
      },
      selectedProcedureForEdit.description
    );

    // Reset form
    setCompName('');
    setCompValue(10);
    setSelectedCatalogId('');
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full w-fit">
            <Stethoscope className="w-3.5 h-3.5" />
            <span>Composição de Custos por Procedimento</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">
            Gestão de Composição e Elementos de Custo
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Adicione tributos, mão de obra, insumos, laboratórios e hora-cadeira para cada procedimento.
          </p>
        </div>

        <button
          onClick={() => setIsNewProcedureModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-2xs transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Novo Procedimento</span>
        </button>
      </div>

      {/* Procedures Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="p-3">Procedimento / Especialidade</th>
                <th className="p-3">Dentista Responsável</th>
                <th className="p-3">Preço Comercial</th>
                <th className="p-3">Custo Direto Total</th>
                <th className="p-3">Margem Contrib. %</th>
                <th className="p-3">Preço Mínimo</th>
                <th className="p-3 text-center">Itens Custo</th>
                <th className="p-3 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
              {procedures.map((proc) => {
                const fin = getProcedureFinancialResult(proc.id);
                const comps = getProcedureCostComponents(proc.id);
                const isMarginOk = (fin?.contribution_margin_percentage || 0) >= 35;

                return (
                  <tr key={proc.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 font-sans">
                      <div className="font-semibold text-slate-900 text-xs">{proc.description}</div>
                      <div className="text-[11px] text-slate-500">{proc.specialty || 'Clínica Geral'}</div>
                    </td>
                    <td className="p-3 font-sans text-slate-700">{proc.dentist_name || 'Geral'}</td>
                    <td className="p-3 font-bold text-slate-900">
                      R$ {proc.final_amount > 0 ? proc.final_amount.toFixed(2) : proc.amount.toFixed(2)}
                    </td>
                    <td className="p-3 text-slate-700">
                      R$ {fin?.total_estimated_cost.toFixed(2) || '0.00'}
                    </td>
                    <td className="p-3 font-sans">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          isMarginOk ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {fin?.contribution_margin_percentage.toFixed(1)}%
                      </span>
                    </td>
                    <td className="p-3 text-slate-800">
                      R$ {fin?.minimum_sales_price.toFixed(2) || '0.00'}
                    </td>
                    <td className="p-3 text-center font-sans">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-bold text-[11px]">
                        {comps.length} componentes
                      </span>
                    </td>
                    <td className="p-3 text-right font-sans">
                      <button
                        onClick={() => setSelectedProcedureForEdit(proc)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-900 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2.5 py-1 rounded-md transition-colors"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Composição</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Procedure Cost Composition Editor */}
      {selectedProcedureForEdit && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl max-h-[90vh] shadow-2xl overflow-y-auto flex flex-col">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <span className="text-xs font-bold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full">
                  Composição de Custos por Procedimento
                </span>
                <h2 className="text-lg font-bold text-slate-900 mt-1">
                  {selectedProcedureForEdit.description}
                </h2>
                <div className="text-xs text-slate-500">
                  Preço Comercial: R$ {selectedProcedureForEdit.final_amount || selectedProcedureForEdit.amount}
                </div>
              </div>
              <button
                onClick={() => setSelectedProcedureForEdit(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-6 flex-1">
              {/* Existing Cost Components List */}
              <div>
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                  Componentes Cadastrados ({getProcedureCostComponents(selectedProcedureForEdit.id).length})
                </h3>

                <div className="space-y-2">
                  {getProcedureCostComponents(selectedProcedureForEdit.id).map((comp) => (
                    <div
                      key={comp.id}
                      className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="font-semibold text-slate-900 flex items-center gap-2">
                          <span>{comp.name}</span>
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              comp.origin === 'REAL'
                                ? 'bg-emerald-100 text-emerald-800'
                                : comp.origin === 'HISTORICAL'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {comp.origin}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-3">
                          <span>Categoria: <strong>{comp.category}</strong></span>
                          <span>·</span>
                          <span>Tipo: <strong>{comp.calc_type}</strong></span>
                          <span>·</span>
                          <span>Fonte: {comp.source}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="font-bold text-slate-900 tabular-nums text-sm">
                          {comp.calc_type === 'UNIT_QTY'
                            ? `${comp.value} x R$ ${comp.unit_cost?.toFixed(2)}`
                            : comp.calc_type === 'PERCENTAGE'
                            ? `${comp.value}%`
                            : comp.calc_type === 'HOURLY'
                            ? `${comp.value}h (Hora-Cadeira)`
                            : `R$ ${comp.value.toFixed(2)}`}
                        </div>

                        <button
                          onClick={() =>
                            deleteProcedureCostComponent(comp.id, selectedProcedureForEdit.description)
                          }
                          className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                          title="Remover componente"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {getProcedureCostComponents(selectedProcedureForEdit.id).length === 0 && (
                    <div className="p-4 border border-dashed border-slate-200 rounded-lg text-center text-xs text-slate-500">
                      Nenhum componente de custo cadastrado. Utilize o formulário abaixo para adicionar.
                    </div>
                  )}
                </div>
              </div>

              {/* Add New Cost Component Form */}
              <form onSubmit={handleAddCostComponent} className="p-4 bg-sky-50/50 border border-sky-100 rounded-xl space-y-4">
                <h3 className="text-xs font-bold text-sky-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-sky-600" />
                  <span>Adicionar Novo Componente de Custo</span>
                </h3>

                {/* Quick Catalog Picker */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Copiar do Catálogo de Insumos/Serviços (Opcional):
                  </label>
                  <select
                    value={selectedCatalogId}
                    onChange={(e) => handleSelectCatalogItem(e.target.value)}
                    className="w-full bg-white border border-slate-200 text-xs rounded-lg p-2 text-slate-800"
                  >
                    <option value="">-- Selecionar do catálogo --</option>
                    {catalog.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        [{cat.category}] {cat.name} — R$ {cat.unit_cost.toFixed(2)}/{cat.unit_of_measure}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Nome do Componente:</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Luva, Resina, Taxa Cartão"
                      value={compName}
                      onChange={(e) => setCompName(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-xs rounded-lg p-2 text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Categoria de Custo:</label>
                    <select
                      value={compCategory}
                      onChange={(e) => setCompCategory(e.target.value as CostCategory)}
                      className="w-full bg-white border border-slate-200 text-xs rounded-lg p-2 text-slate-800"
                    >
                      <option value="MATERIAIS">MATERIAIS & Insumos</option>
                      <option value="TRIBUTOS">TRIBUTOS & Impostos</option>
                      <option value="MAO_DE_OBRA">MÃO DE OBRA / Repasse</option>
                      <option value="LABORATORIOS">LABORATÓRIOS & Terceiros</option>
                      <option value="DESPESAS_OPERACIONAIS">DESPESAS OPERACIONAIS</option>
                      <option value="CUSTOS_FINANCEIROS">CUSTOS FINANCEIROS / Risco</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo de Cálculo:</label>
                    <select
                      value={compCalcType}
                      onChange={(e) => setCompCalcType(e.target.value as CostCalculationType)}
                      className="w-full bg-white border border-slate-200 text-xs rounded-lg p-2 text-slate-800"
                    >
                      <option value="FIXED">Valor Fixo (R$)</option>
                      <option value="PERCENTAGE">Porcentagem (%)</option>
                      <option value="UNIT_QTY">Qtd × Custo Unitário</option>
                      <option value="HOURLY">Horas-Cadeira (Horas)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {compCalcType === 'UNIT_QTY' ? 'Quantidade:' : 'Valor:'}
                    </label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={compValue}
                      onChange={(e) => setCompValue(Number(e.target.value))}
                      className="w-full bg-white border border-slate-200 text-xs rounded-lg p-2 text-slate-800"
                    />
                  </div>

                  {compCalcType === 'UNIT_QTY' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Custo Unitário (R$):</label>
                      <input
                        type="number"
                        step="any"
                        value={compUnitCost}
                        onChange={(e) => setCompUnitCost(Number(e.target.value))}
                        className="w-full bg-white border border-slate-200 text-xs rounded-lg p-2 text-slate-800"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Classificação de Origem:</label>
                    <select
                      value={compOrigin}
                      onChange={(e) => setCompOrigin(e.target.value as CostOrigin)}
                      className="w-full bg-white border border-slate-200 text-xs rounded-lg p-2 text-slate-800"
                    >
                      <option value="ESTIMATED">Estimado (Hipótese Configurável)</option>
                      <option value="HISTORICAL">Histórico (Registros Anteriores)</option>
                      <option value="REAL">Real (Apurado e Validado)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Fonte / Referência:</label>
                    <input
                      type="text"
                      placeholder="Ex: Nota Fiscal, Fornecedor DFL"
                      value={compSource}
                      onChange={(e) => setCompSource(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-xs rounded-lg p-2 text-slate-800"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-2xs transition-colors"
                  >
                    Adicionar à Composição
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal: New Procedure */}
      {isNewProcedureModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Cadastrar Novo Procedimento</h3>
              <button onClick={() => setIsNewProcedureModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleCreateProcedure} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Descrição do Procedimento:</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Faceta em Cerâmica Feldspática"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Preço Comercial Tabela (R$):</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={newAmount}
                  onChange={(e) => setNewAmount(Number(e.target.value))}
                  className="w-full border border-slate-200 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Especialidade:</label>
                <select
                  value={newSpecialty}
                  onChange={(e) => setNewSpecialty(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-slate-800"
                >
                  <option value="Dentística Restauradora">Dentística Restauradora</option>
                  <option value="Implantodontia">Implantodontia</option>
                  <option value="Endodontia">Endodontia</option>
                  <option value="Prótese Odontológica">Prótese Odontológica</option>
                  <option value="Periodontia">Periodontia</option>
                  <option value="Estética Odontológica">Estética Odontológica</option>
                  <option value="Ortodontia">Ortodontia</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNewProcedureModalOpen(false)}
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

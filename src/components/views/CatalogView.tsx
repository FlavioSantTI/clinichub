import React, { useState } from 'react';
import { useBudget } from '../../context/BudgetContext';
import { CostCategory } from '../../types/budget';
import { Boxes, Plus, Search, Trash2, Edit2, CheckCircle, Tag } from 'lucide-react';

export const CatalogView: React.FC = () => {
  const { catalog, addCatalogItem, deleteCatalogItem } = useBudget();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<CostCategory>('MATERIAIS');
  const [unitOfMeasure, setUnitOfMeasure] = useState('unidade');
  const [unitCost, setUnitCost] = useState<number>(10);
  const [supplier, setSupplier] = useState('');

  const filteredCatalog = catalog.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.supplier && item.supplier.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    addCatalogItem({
      clinic_id: '11111111-1111-1111-1111-111111111111',
      code: code || `INS-${Math.floor(Math.random() * 900 + 100)}`,
      name,
      category,
      unit_of_measure: unitOfMeasure,
      unit_cost: unitCost,
      supplier,
      is_active: true,
    });

    // Reset
    setName('');
    setCode('');
    setUnitCost(10);
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded-full w-fit">
            <Boxes className="w-3.5 h-3.5" />
            <span>Catálogo Geral de Materiais, Insumos e Serviços</span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1">Cadastro de Suprimentos & Laboratórios</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Base de custos unitários para composição rápida em procedimentos clínicos.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-2xs transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Cadastrar Insumo / Serviço</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            placeholder="Buscar por código, nome ou fornecedor..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 text-xs rounded-lg pl-9 pr-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <div className="flex items-center gap-2 text-xs w-full sm:w-auto">
          <span className="text-slate-500 font-medium">Categoria:</span>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-xs rounded-lg p-2 text-slate-800 font-semibold"
          >
            <option value="ALL">Todas as Categorias</option>
            <option value="MATERIAIS">MATERIAIS & Consumíveis</option>
            <option value="LABORATORIOS">LABORATÓRIOS & Protéticos</option>
            <option value="TRIBUTOS">TRIBUTOS</option>
            <option value="DESPESAS_OPERACIONAIS">DESPESAS OPERACIONAIS</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="p-3">Código</th>
                <th className="p-3">Nome do Item / Insumo</th>
                <th className="p-3">Categoria</th>
                <th className="p-3">Unidade Medida</th>
                <th className="p-3">Custo Unitário</th>
                <th className="p-3">Fornecedor / Origem</th>
                <th className="p-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
              {filteredCatalog.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-3 font-semibold text-sky-800">{item.code}</td>
                  <td className="p-3 font-sans font-bold text-slate-900">{item.name}</td>
                  <td className="p-3 font-sans">
                    <span className="bg-slate-100 text-slate-700 font-medium px-2 py-0.5 rounded text-[11px]">
                      {item.category}
                    </span>
                  </td>
                  <td className="p-3 font-sans text-slate-600">{item.unit_of_measure}</td>
                  <td className="p-3 font-bold text-slate-900">
                    R$ {item.unit_cost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </td>
                  <td className="p-3 font-sans text-slate-600">{item.supplier || 'N/A'}</td>
                  <td className="p-3 text-right font-sans">
                    <button
                      onClick={() => deleteCatalogItem(item.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 transition-colors rounded-lg hover:bg-red-50"
                      title="Excluir item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}

              {filteredCatalog.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500 font-sans">
                    Nenhum item encontrado no catálogo.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-2xs flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-200 pb-3">
              Cadastrar Insumo ou Serviço
            </h3>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Código Identificador:</label>
                <input
                  type="text"
                  placeholder="Ex: INS-105"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nome do Item:</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Broca Carbide Diamantada Flauta 12"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Categoria:</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CostCategory)}
                  className="w-full border border-slate-200 rounded-lg p-2 text-slate-800"
                >
                  <option value="MATERIAIS">MATERIAIS & Consumíveis</option>
                  <option value="LABORATORIOS">LABORATÓRIOS & Terceiros</option>
                  <option value="TRIBUTOS">TRIBUTOS</option>
                  <option value="DESPESAS_OPERACIONAIS">DESPESAS OPERACIONAIS</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unid. Medida:</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: unidade, tubete, kit"
                    value={unitOfMeasure}
                    onChange={(e) => setUnitOfMeasure(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Custo Unitário (R$):</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={unitCost}
                    onChange={(e) => setUnitCost(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-lg p-2 text-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Fornecedor Habitual:</label>
                <input
                  type="text"
                  placeholder="Ex: Dental Cremer, DFL, LabArt"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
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

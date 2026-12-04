/**
 * PRD v0.3 — Módulo de Orçamentos Inteligentes Types
 */

export type CostOrigin = 'ESTIMATED' | 'HISTORICAL' | 'REAL';

export type CostCategory =
  | 'TRIBUTOS'
  | 'MAO_DE_OBRA'
  | 'MATERIAIS'
  | 'LABORATORIOS'
  | 'DESPESAS_OPERACIONAIS'
  | 'CUSTOS_FINANCEIROS';

export type CostCalculationType = 'FIXED' | 'PERCENTAGE' | 'UNIT_QTY' | 'HOURLY';

export interface CatalogItem {
  id: string;
  clinic_id: string; // Tenant isolation
  code: string;
  name: string;
  category: CostCategory;
  unit_of_measure: string; // e.g. 'unidade', 'ml', 'g', 'caixa', 'hora', 'serviço'
  unit_cost: number;
  supplier?: string;
  notes?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProcedureCostComponent {
  id: string;
  procedure_id: string; // References DbProcedure.id or procedure template ID
  catalog_item_id?: string; // Optional link to catalog item
  name: string;
  category: CostCategory;
  calc_type: CostCalculationType;
  value: number; // Value in R$, %, quantity, or hours depending on calc_type
  unit_cost?: number; // Custo unitário para UNIT_QTY
  origin: CostOrigin;
  source: string; // Fonte/Fornecedor/Referência
  valid_until?: string; // Vigência
  responsible_user: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface CostAuditLog {
  id: string;
  clinic_id: string;
  procedure_id: string;
  procedure_name: string;
  component_name: string;
  field_changed: string;
  old_value: string | number;
  new_value: string | number;
  origin: CostOrigin;
  responsible_user: string;
  timestamp: string;
  notes?: string;
}

export interface FinancialMotorResult {
  procedure_id: string;
  procedure_description: string;
  specialty?: string;
  clinic_id: string;
  
  // Base Inputs
  commercial_amount: number; // Preço de venda comercial praticado ou simulado
  estimated_duration_minutes: number; // Duração estimada da cadeira em minutos
  
  // Detailed Costs Breakdown
  tax_cost: number; // Tributos e encargos sobre receita
  labor_cost: number; // Mão de obra clínica e remuneração profissional
  materials_cost: number; // Insumos e materiais de consumo
  lab_third_party_cost: number; // Laboratórios e serviços terceirizados
  operational_cost: number; // Despesas operacionais alocadas (custo hora-cadeira)
  financial_risk_cost: number; // Custos financeiros e provisões de risco
  
  // 1. Custo Total Estimado por procedimento
  total_estimated_cost: number;
  
  // 2. Margem de contribuição e resultado gerencial projetado
  contribution_margin_amount: number; // R$
  contribution_margin_percentage: number; // %
  projected_net_profit: number; // R$ resultado gerencial
  
  // 3. Preço mínimo de venda
  minimum_sales_price: number;
  
  // 4. Entrada mínima recomendada
  recommended_minimum_downpayment: number;
  
  // 5. Número máximo de parcelas
  max_recommended_installments: number;
  
  // 6. Valor mínimo da parcela
  minimum_installment_amount: number;
  
  // 7. Necessidade estimada de capital de giro
  estimated_working_capital_needed: number;
  
  // Validation status
  missing_parameters: string[]; // Lista de parâmetros ausentes ou expirados
  is_validated: boolean;
}

export interface InstallmentSimulationScenario {
  installments: number;
  installment_amount: number;
  card_fee_percentage: number;
  card_fee_amount: number;
  net_received_amount: number;
  effective_margin_percentage: number;
  working_capital_required: number;
  is_viable: boolean;
}

export interface ClinicGeneralParameters {
  clinic_id: string;
  impostos_pj_rate: number; // %
  impostos_pf_rate: number; // %
  card_gateway_fee_1x: number; // %
  card_gateway_fee_12x: number; // %
  card_anticipation_rate_monthly: number; // % a.m.
  total_chair_count: number; // Quantidade de cadeiras
  operational_hours_per_month: number; // Horas operacionais/mês por cadeira
  fixed_monthly_costs: number; // Custo fixo mensal total da clínica
  chair_hour_rate: number; // Custo fixo por hora de cadeira = fixed_monthly_costs / (chairs * hours)
  default_min_installment_value: number; // R$ parcela mínima padrão (ex R$ 50)
  target_contribution_margin: number; // % Margem alvo mínima desejada (ex 35%)
  
  // Taxas de Administração e Formas de Pagamento
  taxa_pix_discount: number; // % Desconto à vista no PIX (ex 5.0%)
  taxa_boleto_emissao: number; // R$ Taxa fixa por boleto (ex 3.50)
  taxa_boleto_juros_mensal: number; // % Juros/análise de risco boleto (ex 2.0% a.m.)
  boleto_max_installments: number; // Máximo de parcelas no boleto (ex 6x)
}

// Interfaces para o Gerador de Propostas Comerciais
export interface PaymentProposalResult {
  patient_name: string;
  valid_until_date: string; // Ex: 15 dias após emissão
  total_gross_amount: number; // Valor Total Bruto
  commercial_discount_amount: number;
  final_gross_amount: number;
  
  // Custos Diretos Consultados no Database
  total_materials_cost: number; // Insumos diretos
  total_lab_cost: number; // Laboratórios externalizados
  total_direct_cost: number; // Insumos + Laboratórios
  
  // Opção A: PIX / Dinheiro (À Vista)
  pix: {
    downpayment_amount: number; // 100%
    installments: number; // 1x
    discount_percentage: number;
    discount_amount: number;
    total_final: number;
  };
  
  // Opção B: Cartão de Crédito
  card: {
    downpayment_amount: number;
    installments: number;
    installment_amount: number;
    total_final: number;
    min_installment_value: number;
  };

  // Opção C: Boleto Bancário
  boleto: {
    min_required_downpayment: number; // 100% de (Insumos + Lab)
    downpayment_amount: number; // Downpayment aplicado (>= min_required)
    financed_amount: number;
    installments: number;
    installment_amount: number;
    issuance_fee_total: number;
    risk_interest_amount: number;
    total_final: number;
    first_due_days: number; // 30 dias
  };
}

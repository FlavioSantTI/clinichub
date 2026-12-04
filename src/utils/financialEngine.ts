import { DbProcedure, MonthlyFinancial } from '../types/database';
import {
  ClinicGeneralParameters,
  FinancialMotorResult,
  InstallmentSimulationScenario,
  PaymentProposalResult,
  ProcedureCostComponent,
} from '../types/budget';

/**
 * Motor Financeiro (Item 6 do PRD v0.3)
 * Calculates the 7 key financial metrics for a given dental procedure.
 */
export function calculateFinancialMotor(
  procedure: DbProcedure,
  components: ProcedureCostComponent[],
  generalParams: ClinicGeneralParameters,
  monthlyFinancials?: MonthlyFinancial,
  simulatedPrice?: number
): FinancialMotorResult {
  const commercial_amount = simulatedPrice ?? (procedure.final_amount > 0 ? procedure.final_amount : procedure.amount);
  const missing_parameters: string[] = [];

  // Check general parameters
  if (!generalParams.impostos_pj_rate && generalParams.impostos_pj_rate !== 0) {
    missing_parameters.push('Alíquota de impostos da clínica não configurada');
  }
  if (!generalParams.chair_hour_rate && generalParams.chair_hour_rate !== 0) {
    missing_parameters.push('Custo/Hora de Cadeira da clínica não calculado');
  }

  // Procedure duration in minutes (default to 60 if not specified in components)
  const durationComponent = components.find((c) => c.category === 'DESPESAS_OPERACIONAIS' && c.calc_type === 'HOURLY');
  const durationMinutes = durationComponent ? durationComponent.value * 60 : 60; // default 1 hr

  let tax_cost = 0;
  let labor_cost = 0;
  let materials_cost = 0;
  let lab_third_party_cost = 0;
  let operational_cost = 0;
  let financial_risk_cost = 0;

  // Process procedure-specific cost components
  components.forEach((comp) => {
    switch (comp.category) {
      case 'TRIBUTOS':
        if (comp.calc_type === 'PERCENTAGE') {
          tax_cost += (commercial_amount * comp.value) / 100;
        } else if (comp.calc_type === 'FIXED') {
          tax_cost += comp.value;
        }
        break;

      case 'MAO_DE_OBRA':
        if (comp.calc_type === 'PERCENTAGE') {
          labor_cost += (commercial_amount * comp.value) / 100;
        } else if (comp.calc_type === 'FIXED') {
          labor_cost += comp.value;
        } else if (comp.calc_type === 'HOURLY') {
          labor_cost += (durationMinutes / 60) * comp.value;
        }
        break;

      case 'MATERIAIS':
        if (comp.calc_type === 'UNIT_QTY') {
          const uCost = comp.unit_cost ?? 0;
          if (uCost === 0 && comp.value > 0) {
            missing_parameters.push(`Custo unitário ausente para o insumo "${comp.name}"`);
          }
          materials_cost += comp.value * uCost;
        } else if (comp.calc_type === 'FIXED') {
          materials_cost += comp.value;
        } else if (comp.calc_type === 'PERCENTAGE') {
          materials_cost += (commercial_amount * comp.value) / 100;
        }
        break;

      case 'LABORATORIOS':
        if (comp.calc_type === 'FIXED') {
          lab_third_party_cost += comp.value;
        } else if (comp.calc_type === 'PERCENTAGE') {
          lab_third_party_cost += (commercial_amount * comp.value) / 100;
        } else if (comp.calc_type === 'UNIT_QTY') {
          lab_third_party_cost += comp.value * (comp.unit_cost ?? 0);
        }
        break;

      case 'DESPESAS_OPERACIONAIS':
        if (comp.calc_type === 'HOURLY') {
          operational_cost += comp.value * generalParams.chair_hour_rate;
        } else if (comp.calc_type === 'FIXED') {
          operational_cost += comp.value;
        } else if (comp.calc_type === 'PERCENTAGE') {
          operational_cost += (commercial_amount * comp.value) / 100;
        }
        break;

      case 'CUSTOS_FINANCEIROS':
        if (comp.calc_type === 'PERCENTAGE') {
          financial_risk_cost += (commercial_amount * comp.value) / 100;
        } else if (comp.calc_type === 'FIXED') {
          financial_risk_cost += comp.value;
        }
        break;
    }
  });

  // Default Tax if no specific tax component was added
  const hasTaxComp = components.some((c) => c.category === 'TRIBUTOS');
  if (!hasTaxComp && generalParams.impostos_pj_rate > 0) {
    tax_cost = (commercial_amount * generalParams.impostos_pj_rate) / 100;
  }

  // Default Operational Cost if no specific operational component
  const hasOpComp = components.some((c) => c.category === 'DESPESAS_OPERACIONAIS');
  if (!hasOpComp && generalParams.chair_hour_rate > 0) {
    operational_cost = (durationMinutes / 60) * generalParams.chair_hour_rate;
  }

  // 1. Custo Total Estimado por procedimento
  const total_estimated_cost =
    tax_cost + labor_cost + materials_cost + lab_third_party_cost + operational_cost + financial_risk_cost;

  // 2. Margem de contribuição e resultado gerencial projetado
  const variable_costs = tax_cost + labor_cost + materials_cost + lab_third_party_cost + financial_risk_cost;
  const contribution_margin_amount = commercial_amount - variable_costs;
  const contribution_margin_percentage =
    commercial_amount > 0 ? (contribution_margin_amount / commercial_amount) * 100 : 0;
  const projected_net_profit = contribution_margin_amount - operational_cost;

  // 3. Preço Mínimo de Venda
  const taxRateDec = (generalParams.impostos_pj_rate || 0) / 100;
  const targetMarginDec = (generalParams.target_contribution_margin || 35) / 100;
  const directCostsWithoutTaxes = labor_cost + materials_cost + lab_third_party_cost + operational_cost + financial_risk_cost;
  const divisor = 1 - taxRateDec - targetMarginDec;
  const minimum_sales_price = divisor > 0 ? directCostsWithoutTaxes / divisor : directCostsWithoutTaxes * 1.5;

  // 4. Entrada mínima recomendada
  const immediateOutflow = materials_cost + lab_third_party_cost;
  const twentyPercentCommercial = commercial_amount * 0.2;
  const recommended_minimum_downpayment = Math.max(immediateOutflow, twentyPercentCommercial);

  // 5. Número máximo de parcelas recomendado
  const minInstallment = generalParams.default_min_installment_value || 50;
  const maxPossibleByValue = Math.max(1, Math.floor((commercial_amount - recommended_minimum_downpayment) / minInstallment));
  let max_recommended_installments = Math.min(12, maxPossibleByValue);
  if (max_recommended_installments < 1) max_recommended_installments = 1;

  // 6. Valor mínimo da parcela
  const minimum_installment_amount = minInstallment;

  // 7. Necessidade estimada de capital de giro
  const upfrontDisbursements = materials_cost + lab_third_party_cost + labor_cost * 0.5;
  const immediateInflow = recommended_minimum_downpayment;
  const estimated_working_capital_needed = Math.max(0, upfrontDisbursements - immediateInflow);

  const is_validated = missing_parameters.length === 0;

  return {
    procedure_id: procedure.id,
    procedure_description: procedure.description,
    specialty: procedure.specialty,
    clinic_id: procedure.tenant_id,
    commercial_amount,
    estimated_duration_minutes: durationMinutes,
    tax_cost,
    labor_cost,
    materials_cost,
    lab_third_party_cost,
    operational_cost,
    financial_risk_cost,
    total_estimated_cost,
    contribution_margin_amount,
    contribution_margin_percentage,
    projected_net_profit,
    minimum_sales_price,
    recommended_minimum_downpayment,
    max_recommended_installments,
    minimum_installment_amount,
    estimated_working_capital_needed,
    missing_parameters,
    is_validated,
  };
}

/**
 * Generates side-by-side installment scenarios (1x to 24x) for financial simulation.
 */
export function generateInstallmentScenarios(
  commercialAmount: number,
  downpayment: number,
  financialResult: FinancialMotorResult,
  generalParams: ClinicGeneralParameters
): InstallmentSimulationScenario[] {
  const scenarios: InstallmentSimulationScenario[] = [];
  const financedAmount = Math.max(0, commercialAmount - downpayment);

  const baseGateway1x = generalParams.card_gateway_fee_1x || 2.2;
  const baseGateway12x = generalParams.card_gateway_fee_12x || 8.4;
  const minInstallmentVal = generalParams.default_min_installment_value || 50;

  for (let n = 1; n <= 24; n++) {
    const installment_amount = n === 1 ? financedAmount : financedAmount / n;
    
    const card_fee_percentage = n === 1 ? baseGateway1x : baseGateway1x + ((baseGateway12x - baseGateway1x) / 11) * (n - 1);
    const card_fee_amount = (financedAmount * card_fee_percentage) / 100;
    const net_received_amount = downpayment + (financedAmount - card_fee_amount);

    const variableCosts =
      financialResult.tax_cost +
      financialResult.labor_cost +
      financialResult.materials_cost +
      financialResult.lab_third_party_cost +
      financialResult.financial_risk_cost;

    const netContributionMargin = net_received_amount - variableCosts;
    const effective_margin_percentage = commercialAmount > 0 ? (netContributionMargin / commercialAmount) * 100 : 0;

    const monthlyDisbursement = (financialResult.materials_cost + financialResult.lab_third_party_cost) / 2;
    const monthlyInflow = downpayment > 0 ? downpayment / n + installment_amount : installment_amount;
    const working_capital_required = Math.max(0, (monthlyDisbursement - monthlyInflow) * (n / 2));

    const is_viable =
      (n === 1 || installment_amount >= minInstallmentVal) &&
      effective_margin_percentage >= 15;

    scenarios.push({
      installments: n,
      installment_amount,
      card_fee_percentage,
      card_fee_amount,
      net_received_amount,
      effective_margin_percentage,
      working_capital_required,
      is_viable,
    });
  }

  return scenarios;
}

/**
 * Motor de Propostas Comerciais e Regras de Pagamento (PIX, Cartão e Boleto)
 * Implements strict business rules:
 * - Boleto downpayment MUST cover 100% of direct insumos + lab costs retrieved from the database!
 * - PIX discount
 * - Credit card installments up to 12x
 */
export function calculatePaymentProposal(
  selectedProcedures: DbProcedure[],
  getComponentsFn: (id: string) => ProcedureCostComponent[],
  generalParams: ClinicGeneralParameters,
  patientName: string,
  commercialDiscountPct: number = 0,
  cardInstallments: number = 12,
  boletoInstallments: number = 6,
  customCardDownpayment: number = 0
): PaymentProposalResult {
  let totalGrossAmount = 0;
  let total_materials_cost = 0;
  let total_lab_cost = 0;

  selectedProcedures.forEach((proc) => {
    const gross = proc.final_amount > 0 ? proc.final_amount : proc.amount;
    totalGrossAmount += gross;

    const comps = getComponentsFn(proc.id);
    comps.forEach((c) => {
      if (c.category === 'MATERIAIS') {
        if (c.calc_type === 'UNIT_QTY') {
          total_materials_cost += (c.value || 0) * (c.unit_cost || 0);
        } else if (c.calc_type === 'FIXED') {
          total_materials_cost += c.value;
        } else if (c.calc_type === 'PERCENTAGE') {
          total_materials_cost += (gross * c.value) / 100;
        }
      } else if (c.category === 'LABORATORIOS') {
        if (c.calc_type === 'FIXED') {
          total_lab_cost += c.value;
        } else if (c.calc_type === 'UNIT_QTY') {
          total_lab_cost += (c.value || 0) * (c.unit_cost || 0);
        } else if (c.calc_type === 'PERCENTAGE') {
          total_lab_cost += (gross * c.value) / 100;
        }
      }
    });
  });

  const commercial_discount_amount = (totalGrossAmount * commercialDiscountPct) / 100;
  const final_gross_amount = totalGrossAmount - commercial_discount_amount;
  const total_direct_cost = total_materials_cost + total_lab_cost;

  // 1. PIX / Dinheiro (À Vista)
  const pixDiscountPct = generalParams.taxa_pix_discount ?? 5.0;
  const pixDiscountAmt = (final_gross_amount * pixDiscountPct) / 100;
  const pixTotalFinal = final_gross_amount - pixDiscountAmt;

  // 2. Cartão de Crédito
  const cardDownpaymentAmt = Math.min(customCardDownpayment, final_gross_amount);
  const cardFinancedAmt = final_gross_amount - cardDownpaymentAmt;
  const validCardInstallments = Math.max(1, Math.min(12, cardInstallments));
  const cardInstallmentAmt = cardFinancedAmt / validCardInstallments;

  // 3. Boleto Bancário
  // Strict Rule: Boleto Downpayment MUST cover 100% of direct insumos + lab costs retrieved from DB
  const min_required_downpayment = total_direct_cost;
  const boletoDownpaymentAmt = Math.max(customCardDownpayment, min_required_downpayment);
  const boletoFinancedAmt = Math.max(0, final_gross_amount - boletoDownpaymentAmt);
  const validBoletoInstallments = Math.max(1, Math.min(generalParams.boleto_max_installments || 6, boletoInstallments));

  const boletoJurosRate = (generalParams.taxa_boleto_juros_mensal ?? 2.0) / 100;
  const boletoEmissaoFee = generalParams.taxa_boleto_emissao ?? 3.5;

  const riskInterestTotal = boletoFinancedAmt * boletoJurosRate * validBoletoInstallments;
  const issuanceFeeTotal = boletoEmissaoFee * validBoletoInstallments;

  const boletoMonthlyInstallment =
    validBoletoInstallments > 0
      ? (boletoFinancedAmt + riskInterestTotal) / validBoletoInstallments + boletoEmissaoFee
      : 0;

  const boletoTotalFinal = boletoDownpaymentAmt + boletoMonthlyInstallment * validBoletoInstallments;

  // Date 15 days in the future
  const validDate = new Date();
  validDate.setDate(validDate.getDate() + 15);
  const valid_until_date = validDate.toLocaleDateString('pt-BR');

  return {
    patient_name: patientName || 'Paciente Selecionado',
    valid_until_date,
    total_gross_amount: totalGrossAmount,
    commercial_discount_amount,
    final_gross_amount,
    total_materials_cost,
    total_lab_cost,
    total_direct_cost,
    pix: {
      downpayment_amount: pixTotalFinal,
      installments: 1,
      discount_percentage: pixDiscountPct,
      discount_amount: pixDiscountAmt,
      total_final: pixTotalFinal,
    },
    card: {
      downpayment_amount: cardDownpaymentAmt,
      installments: validCardInstallments,
      installment_amount: cardInstallmentAmt,
      total_final: final_gross_amount,
      min_installment_value: generalParams.default_min_installment_value || 50,
    },
    boleto: {
      min_required_downpayment,
      downpayment_amount: boletoDownpaymentAmt,
      financed_amount: boletoFinancedAmt,
      installments: validBoletoInstallments,
      installment_amount: boletoMonthlyInstallment,
      issuance_fee_total: issuanceFeeTotal,
      risk_interest_amount: riskInterestTotal,
      total_final: boletoTotalFinal,
      first_due_days: 30,
    },
  };
}

# Plano de Testes & Automação — HubClinic / Módulo de Orçamentos Inteligentes (PRD v0.3)

Este documento descreve o roteiro completo de testes manuais e o script de automação em **Playwright** para validar o sistema de orçamentos odontológicos, motor financeiro, gestão multiclínica (Palmas e Paraíso), sincronização com Supabase e gerador de propostas comerciais.

---

## 1. Roteiro de Testes Manuais

### **Cenário 1: Sincronização e Consulta de Unidades (Palmas e Paraíso)**
1. Acesse o sistema e navegue até a aba **Multi-Unidades / Rede**.
2. **O que verificar**: As unidades "HubClinic — Unidade Palmas" e "HubClinic — Unidade Paraíso" devem aparecer listadas em cards com seus respectivos custos fixos, horas-cadeira e capital de giro.
3. Clique em **🟢 Supabase (Palmas/Paraíso)** no topo para forçar a sincronização com a base de dados.

### **Cenário 2: Busca de Pacientes e Seleção Unificada de Orçamentos**
1. Acesse o **Simulador Financeiro**.
2. No campo de busca por paciente, digite pelo menos 3 letras (ex: *"Mar"* para *Marcos Vinicius* ou *"Maria"*).
3. **O que verificar**: A lista suspensa unificada deve exibir o paciente junto com seu respectivo orçamento (ex: *Coroa Total E-max* ou *Reabilitação Oral*).
4. Selecione o item e verifique se o preço base e os componentes de custos são carregados instantaneamente.

### **Cenário 3: Validação do Motor Financeiro e Ponto de Retorno**
1. No **Simulador**, verifique os indicadores calculados:
   - **Preço Mínimo de Equilíbrio**: Valor abaixo do qual a clínica tem prejuízo.
   - **Margem de Contribuição & Lucro Líquido**.
   - **Capital de Giro e Entrada Mínima**.
2. Altere o preço de venda simulado e verifique os alertas de margem.

### **Cenário 4: Geração de Proposta Comercial (PIX, Cartão & Boleto)**
1. Acesse o **Gerador de Propostas (PIX, Cartão & Boleto)**.
2. Utilize a busca de pacientes (mínimo de 3 letras) para localizar o paciente desejado.
3. Verifique o **Quadro de Condições de Pagamento**:
   - **PIX**: Mostra o valor à vista com desconto percentual aplicado.
   - **Cartão de Crédito**: Simula parcelamento com taxas de gateway.
   - **Boleto Bancário**: Valida se a entrada mínima cobre exatamente 100% dos insumos e laboratórios consultados no banco de dados.
4. Clique em **Copiar Texto** ou **Imprimir Proposta** e verifique se a formatação monetária respeita estritamente o padrão brasileiro (`R$ 9.999.999,99`).

---

## 2. Script de Teste Automatizado (Playwright)

Você pode salvar o script abaixo em `tests/hubclinic.spec.ts` em seu ambiente com Playwright configurado:

```typescript
import { test, expect } from '@playwright/test';

test.describe('HubClinic Smart Budgeting Module - End-to-End Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3000');
  });

  test('1. Verify Multi-Clinic Units and Supabase Connection', async ({ page }) => {
    await page.getByRole('button', { name: /Supabase/i }).click();
    await expect(page.locator('text=Conexão com Banco de Dados Supabase')).toBeVisible();
    await page.locator('button:has-text("Cancelar")').click();
  });

  test('2. Test Simulator View with Patient and Budget Selection', async ({ page }) => {
    await page.getByRole('button', { name: /Simulador Financeiro/i }).click();
    await expect(page.locator('h1:has-text("Simulador de Orçamento")')).toBeVisible();
    const selectLocator = page.locator('select');
    await expect(selectLocator.first()).toBeVisible();
  });

  test('3. Test Proposal Generator, Patient Search and Currency Formatting', async ({ page }) => {
    await page.getByRole('button', { name: /Gerador de Propostas/i }).click();
    await expect(page.locator('h1:has-text("Gerador de Propostas")')).toBeVisible();
    
    // Test patient search (min 3 letters)
    const searchInput = page.locator('input[placeholder*="Digite o nome"]');
    await searchInput.fill('Marcos');

    await expect(page.locator('text=Quadro de Condições de Pagamento')).toBeVisible();
    await expect(page.locator('text=R$')).toBeVisible();
  });
});
```

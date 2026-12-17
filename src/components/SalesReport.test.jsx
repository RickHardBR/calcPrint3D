import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { describe, expect, test, vi } from 'vitest';
import { SalesReport } from './SalesReport';
import { buildSaleEntry } from '../utils/salesReport';
import { darkTheme } from '../styles/theme';

const currentEntryData = {
  printerName: 'Anycubic Kobra S1 V2 Combo (ACE 2 Pro)',
  powerW: 280,
  filamentBrandName: 'Voolt3D',
  filamentTypeName: 'PLA',
  filamentPriceKg: 110,
  printWeightGrams: 70,
  printTimeHours: 2,
  printTimeMinutes: 0,
  energyTariff: 1.15,
  machineDepreciationRate: 1.5,
  failureRate: 5,
  profitMargin: 100,
  additionalItems: [
    { id: 1, description: 'Argola', quantity: '1', unitPrice: '2.00' },
  ],
  costs: {
    filamentCost: 7.7,
    energyCost: 0.64,
    machineCost: 3.0,
    totalProductionCost: 11.34,
    additionalItemsTotal: 2.0,
    profitValue: 12.47,
    baseSuggestedPrice: 23.81,
    suggestedPrice: 25.81,
  },
};

const renderWithTheme = (ui) =>
  render(<ThemeProvider theme={darkTheme}>{ui}</ThemeProvider>);

describe('SalesReport', () => {
  test('exibe aba do cliente com itens discriminados sem custos e aba do vendedor com todos os custos', () => {
    renderWithTheme(
      <SalesReport
        currentEntryData={currentEntryData}
        salesList={[]}
        onAddToList={vi.fn()}
        onRemoveFromList={vi.fn()}
        onClearList={vi.fn()}
      />
    );

    expect(screen.getByText('Total a Pagar')).toBeDefined();
    expect(screen.getByText('Totais')).toBeDefined();
    expect(screen.getAllByText('140 grs').length).toBe(2);
    expect(screen.getAllByText('2h 00m').length).toBe(2);
    expect(screen.getByText(/Argola/i)).toBeDefined();
    expect(screen.getAllByText(/23,81/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/2,00/).length).toBeGreaterThan(0);

    const copyBtn = screen.getByRole('button', { name: /Copiar para WhatsApp/i });
    const whatsappBtn = screen.getByRole('button', { name: /Enviar no WhatsApp/i });
    expect(copyBtn.getAttribute('data-tip')).toBe('Enviar texto para o whatsApp');
    expect(whatsappBtn.getAttribute('data-tip')).toBe('Enviar PDF');

    expect(screen.queryByText('Custo de Produção')).toBeNull();

    fireEvent.click(screen.getByRole('tab', { name: /Relatório do Vendedor/i }));

    expect(screen.getByText('Custo de Produção')).toBeDefined();
    expect(screen.getByText('Filamento Gasto')).toBeDefined();
    expect(screen.getByText('70 g')).toBeDefined();
    expect(screen.getByText('Tempo Total de Impressão')).toBeDefined();
    expect(screen.getByText('2h 00min')).toBeDefined();
    expect(screen.getByText('Lucro Líquido Total')).toBeDefined();
    expect(screen.getByText(/Material/i)).toBeDefined();
  });

  test('adiciona peça à lista de venda ao clicar em Adicionar Peça à Lista', () => {
    const onAddToList = vi.fn();

    renderWithTheme(
      <SalesReport
        currentEntryData={currentEntryData}
        salesList={[]}
        onAddToList={onAddToList}
        onRemoveFromList={vi.fn()}
        onClearList={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText(/Nome da Peça/i), {
      target: { value: 'Chaveiro Fênix' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Adicionar Peça à Lista/i }));

    expect(onAddToList).toHaveBeenCalledTimes(1);
    expect(onAddToList.mock.calls[0][0].name).toBe('Chaveiro Fênix');
  });

  test('exibe dados personalizados da empresa na prévia do cliente quando preenchidos', () => {
    renderWithTheme(
      <SalesReport
        currentEntryData={currentEntryData}
        salesList={[]}
        onAddToList={vi.fn()}
        onRemoveFromList={vi.fn()}
        onClearList={vi.fn()}
        sellerProfile={{
          businessName: 'Minha Loja 3D',
          phone: '(11) 91234-5678',
          contact: '@minhaloja3d',
          document: '',
          notes: 'Pagamento via PIX.',
          logoDataUrl: '',
          logoWidth: 0,
          logoHeight: 0,
        }}
        onChangeSellerProfile={vi.fn()}
        onResetSellerProfile={vi.fn()}
      />
    );

    expect(screen.getByText('Minha Loja 3D')).toBeDefined();
    expect(screen.getByText(/Pagamento via PIX\./i)).toBeDefined();
  });

  test('separa clientes diferentes na aba do cliente e permite filtrar na aba do vendedor', () => {
    const itemMaria = buildSaleEntry({
      id: 1,
      name: 'Vaso Espiral',
      clientName: 'Maria',
      quantity: 1,
      ...currentEntryData,
      additionalItems: [],
      costs: { ...currentEntryData.costs, additionalItemsTotal: 0, suggestedPrice: 23.81 },
    });
    const itemJoao = buildSaleEntry({
      id: 2,
      name: 'Suporte Controle',
      clientName: 'João',
      quantity: 1,
      ...currentEntryData,
      additionalItems: [],
      costs: { ...currentEntryData.costs, additionalItemsTotal: 0, suggestedPrice: 30.0 },
    });

    renderWithTheme(
      <SalesReport
        currentEntryData={currentEntryData}
        salesList={[itemMaria, itemJoao]}
        onAddToList={vi.fn()}
        onRemoveFromList={vi.fn()}
        onRemoveClientFromList={vi.fn()}
        onClearList={vi.fn()}
      />
    );

    // Aba do cliente mostra apenas Maria por padrão (nunca mistura com João)
    const tabPanel = screen.getByRole('tabpanel');
    expect(tabPanel.textContent).toContain('Vaso Espiral');
    expect(tabPanel.textContent).not.toContain('Suporte Controle');

    // Troca para o cliente João
    fireEvent.click(screen.getByRole('button', { name: /João \(1\)/i }));
    expect(screen.getByRole('tabpanel').textContent).toContain('Suporte Controle');
    expect(screen.getByRole('tabpanel').textContent).not.toContain('Vaso Espiral');

    // Na aba do vendedor, Todos mostra ambos os itens
    fireEvent.click(screen.getByRole('tab', { name: /Relatório do Vendedor/i }));
    const sellerPanel = screen.getByRole('tabpanel');
    expect(sellerPanel.textContent).toContain('Vaso Espiral');
    expect(sellerPanel.textContent).toContain('Suporte Controle');
  });

  test('dispara edição ao clicar no botão Editar e exibe Salvar/Cancelar no modo edição', () => {
    const item = buildSaleEntry({
      id: 1,
      name: 'Vaso Espiral',
      clientName: 'Maria',
      quantity: 1,
      ...currentEntryData,
      additionalItems: [],
      costs: { ...currentEntryData.costs, additionalItemsTotal: 0, suggestedPrice: 23.81 },
    });
    const onStartEditItem = vi.fn();
    const onSaveEditItem = vi.fn(() => item);
    const onCancelEditItem = vi.fn();

    const { rerender } = renderWithTheme(
      <SalesReport
        currentEntryData={currentEntryData}
        salesList={[item]}
        onAddToList={vi.fn()}
        onRemoveFromList={vi.fn()}
        onClearList={vi.fn()}
        onStartEditItem={onStartEditItem}
        onSaveEditItem={onSaveEditItem}
        onCancelEditItem={onCancelEditItem}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Editar Vaso Espiral' }));
    expect(onStartEditItem).toHaveBeenCalledWith(item);

    rerender(
      <SalesReport
        currentEntryData={currentEntryData}
        salesList={[item]}
        onAddToList={vi.fn()}
        onRemoveFromList={vi.fn()}
        onClearList={vi.fn()}
        editingSaleId={1}
        onStartEditItem={onStartEditItem}
        onSaveEditItem={onSaveEditItem}
        onCancelEditItem={onCancelEditItem}
      />
    );

    expect(screen.getByText('Editando')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: /Salvar Alterações/i }));
    expect(onSaveEditItem).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar edição' }));
    expect(onCancelEditItem).toHaveBeenCalledTimes(1);
  });
});

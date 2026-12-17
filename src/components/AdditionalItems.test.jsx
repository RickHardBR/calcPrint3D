import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { describe, expect, test, vi } from 'vitest';
import { AdditionalItems } from './AdditionalItems';
import { darkTheme } from '../styles/theme';

const renderWithTheme = (ui) =>
  render(<ThemeProvider theme={darkTheme}>{ui}</ThemeProvider>);

describe('AdditionalItems', () => {
  test('renderiza os campos e calcula o total (quantidade x preço unitário)', () => {
    renderWithTheme(
      <AdditionalItems
        items={[{ id: 1, description: 'Argola chaveiro', quantity: '4', unitPrice: '2.50' }]}
        onChangeItem={vi.fn()}
        onAddItem={vi.fn()}
        onRemoveItem={vi.fn()}
      />
    );

    expect(screen.getByLabelText('Descrição')).toBeDefined();
    expect(screen.getByLabelText('Quantidade')).toBeDefined();
    expect(screen.getByLabelText('Preço unitário')).toBeDefined();
    expect(screen.getByTestId('additional-item-total').textContent).toContain('10,00');
  });

  test('dispara onAddItem ao clicar no botão de adicionar (+)', () => {
    const onAddItem = vi.fn();

    renderWithTheme(
      <AdditionalItems
        items={[{ id: 1, description: '', quantity: '', unitPrice: '' }]}
        onChangeItem={vi.fn()}
        onAddItem={onAddItem}
        onRemoveItem={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Adicionar linha' }));
    expect(onAddItem).toHaveBeenCalledTimes(1);
  });

  test('dispara onRemoveItem ao clicar no botão de remover', () => {
    const onRemoveItem = vi.fn();

    renderWithTheme(
      <AdditionalItems
        items={[
          { id: 1, description: 'Imã', quantity: '2', unitPrice: '1.50' },
          { id: 2, description: 'Caixa', quantity: '1', unitPrice: '3.00' },
        ]}
        onChangeItem={vi.fn()}
        onAddItem={vi.fn()}
        onRemoveItem={onRemoveItem}
      />
    );

    const removeButtons = screen.getAllByRole('button', { name: 'Remover linha' });
    fireEvent.click(removeButtons[0]);
    expect(onRemoveItem).toHaveBeenCalledWith(1);
  });
});

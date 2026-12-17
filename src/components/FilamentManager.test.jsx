import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { describe, it, expect, vi } from 'vitest';
import { FilamentManager } from './FilamentManager';
import { getTheme } from '../styles/theme';

const renderWithTheme = (ui) =>
  render(<ThemeProvider theme={getTheme('dark')}>{ui}</ThemeProvider>);

describe('FilamentManager', () => {
  it('renderiza formulário de cadastro e lista de filamentos em estoque', () => {
    const onCreate = vi.fn().mockResolvedValue({ data: {}, error: null });
    const filaments = [
      {
        id: 'f1',
        name: 'PLA Silk Preto',
        brand: '3D Lab',
        material_type: 'PLA',
        code: 'PLA-01',
        temp_nozzle_min: 195,
        temp_nozzle_max: 215,
        temp_bed: 60,
        spool_weight_grams: 1000,
        stock_grams: 800,
        length_meters: 330,
        remaining_meters: 264,
        price_per_kg: 120,
      },
    ];

    renderWithTheme(
      <FilamentManager
        filaments={filaments}
        onCreate={onCreate}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onRestock={vi.fn()}
      />
    );

    expect(screen.getByText(/PLA Silk Preto/i)).toBeInTheDocument();
    expect(screen.getByText(/PLA-01/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Nome \/ Cor do Filamento/i), {
      target: { value: 'PETG Azul' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Cadastrar Filamento/i }));
    expect(onCreate).toHaveBeenCalledTimes(1);
  });
});

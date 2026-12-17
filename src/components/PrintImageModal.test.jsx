import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { describe, it, expect, vi } from 'vitest';
import { PrintImageModal } from './PrintImageModal';
import { getTheme } from '../styles/theme';

const renderWithTheme = (ui) =>
  render(<ThemeProvider theme={getTheme('dark')}>{ui}</ThemeProvider>);

describe('PrintImageModal', () => {
  it('não renderiza quando isOpen é falso', () => {
    const { container } = renderWithTheme(
      <PrintImageModal isOpen={false} onClose={vi.fn()} onConfirm={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renderiza opções e permite imprimir sem imagem ou cancelar', () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn();

    renderWithTheme(
      <PrintImageModal
        isOpen
        reportType="client"
        onClose={onClose}
        onConfirm={onConfirm}
      />
    );

    expect(screen.getByText(/Incluir imagem no relatório/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Imprimir com imagem/i })
    ).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Imprimir sem imagem/i }));
    expect(onConfirm).toHaveBeenCalledWith(null);

    fireEvent.click(screen.getByRole('button', { name: /Cancelar/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

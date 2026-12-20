import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { describe, it, expect, vi } from 'vitest';
import { ClientSearchFilter } from './ClientSearchFilter';
import { getTheme } from '../styles/theme';

const renderWithTheme = (ui) =>
  render(<ThemeProvider theme={getTheme('dark')}>{ui}</ThemeProvider>);

describe('ClientSearchFilter', () => {
  const groups = [
    { key: 'maria', label: 'Maria Silva', entries: [{ id: 1 }, { id: 2 }] },
    { key: 'joao', label: 'João Souza', entries: [{ id: 3 }] },
  ];

  it('filtra clientes ao digitar e chama onChange ao selecionar', () => {
    const onChange = vi.fn();

    renderWithTheme(
      <ClientSearchFilter
        groups={groups}
        value="__all__"
        onChange={onChange}
        totalCount={3}
      />
    );

    const input = screen.getByRole('combobox');
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'joao' } });

    expect(screen.getByText('João Souza')).toBeInTheDocument();
    expect(screen.queryByText('Maria Silva')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('João Souza'));
    expect(onChange).toHaveBeenCalledWith('joao');
  });
});

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { describe, expect, test, vi } from 'vitest';
import { SellerProfileForm } from './SellerProfileForm';
import { EMPTY_SELLER_PROFILE } from '../utils/sellerProfile';
import { darkTheme } from '../styles/theme';

const renderWithTheme = (ui) =>
  render(<ThemeProvider theme={darkTheme}>{ui}</ThemeProvider>);

describe('SellerProfileForm', () => {
  test('expande o painel e atualiza o nome da empresa/vendedor', () => {
    const onChangeProfile = vi.fn();

    renderWithTheme(
      <SellerProfileForm
        profile={EMPTY_SELLER_PROFILE}
        onChangeProfile={onChangeProfile}
        onResetProfile={vi.fn()}
      />
    );

    expect(screen.queryByLabelText(/Nome da Empresa \/ Vendedor/i)).toBeNull();

    fireEvent.click(
      screen.getByRole('button', { name: /Dados da Empresa \/ Vendedor/i })
    );

    const nameInput = screen.getByLabelText(/Nome da Empresa \/ Vendedor/i);
    fireEvent.change(nameInput, { target: { value: 'Studio 3D Prints' } });

    expect(onChangeProfile).toHaveBeenCalledWith({ businessName: 'Studio 3D Prints' });
  });

  test('exibe Limpar dados quando há informações preenchidas e chama onResetProfile', () => {
    const onResetProfile = vi.fn();

    renderWithTheme(
      <SellerProfileForm
        profile={{ ...EMPTY_SELLER_PROFILE, businessName: 'Maker Lab' }}
        onChangeProfile={vi.fn()}
        onResetProfile={onResetProfile}
      />
    );

    fireEvent.click(
      screen.getByRole('button', { name: /Dados da Empresa \/ Vendedor/i })
    );
    fireEvent.click(screen.getByRole('button', { name: /Limpar dados/i }));

    expect(onResetProfile).toHaveBeenCalledTimes(1);
  });
});

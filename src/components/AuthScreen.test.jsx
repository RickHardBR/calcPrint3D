import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { describe, it, expect, vi } from 'vitest';
import { AuthScreen } from './AuthScreen';
import { getTheme } from '../styles/theme';

const renderWithTheme = (ui) =>
  render(<ThemeProvider theme={getTheme('dark')}>{ui}</ThemeProvider>);

describe('AuthScreen', () => {
  it('renderiza formulário de login e alterna para cadastro', () => {
    const onSignIn = vi.fn().mockResolvedValue({ error: null });
    const onSignUp = vi.fn().mockResolvedValue({ data: {}, error: null });

    renderWithTheme(<AuthScreen onSignIn={onSignIn} onSignUp={onSignUp} />);

    expect(screen.getByText(/Entrar na Calculadora/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Criar Conta/i }));
    expect(screen.getByLabelText(/Nome completo/i)).toBeInTheDocument();
    expect(screen.getByText(/Criar minha conta/i)).toBeInTheDocument();
  });
});

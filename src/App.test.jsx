import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import App from './App';

test('Renderiza o título Fênix Calc - 3D e soma itens adicionais no preço final', () => {
  render(<App />);

  expect(screen.getByRole('heading', { name: /Fênix Calc - 3D/i })).toBeDefined();

  fireEvent.change(screen.getByLabelText('Descrição'), { target: { value: 'Argola' } });
  fireEvent.change(screen.getByLabelText('Quantidade'), { target: { value: '2' } });
  fireEvent.change(screen.getByLabelText('Preço unitário'), { target: { value: '5.50' } });

  expect(screen.getByTestId('additional-item-total').textContent).toContain('11,00');
  expect(screen.getByText(/Inclui R\$\s*11,00 em itens adicionais/i)).toBeDefined();
});

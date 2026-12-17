import React from 'react';
import { render, screen } from '@testing-library/react';
import { ThemeProvider } from 'styled-components';
import { describe, expect, test } from 'vitest';
import { FenixLogo } from './FenixLogo';
import { darkTheme } from '../styles/theme';

describe('FenixLogo', () => {
  test('renderiza o título Fênix Calc - 3D e o emblema SVG', () => {
    render(
      <ThemeProvider theme={darkTheme}>
        <FenixLogo />
      </ThemeProvider>
    );

    expect(screen.getByRole('heading', { name: /Fênix Calc - 3D/i })).toBeDefined();
    expect(screen.getByRole('img', { name: /Fênix Calc - 3D/i })).toBeDefined();
  });
});

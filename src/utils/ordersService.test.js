import { describe, it, expect } from 'vitest';
import {
  computeNextOrderNumber,
  extractOrderSequence,
  formatOrderNumber,
} from './ordersService';

describe('ordersService', () => {
  it('formata e incrementa o número sequencial do pedido', () => {
    expect(formatOrderNumber(1)).toBe('PED-0001');
    expect(formatOrderNumber(42)).toBe('PED-0042');
    expect(extractOrderSequence('PED-0007')).toBe(7);

    expect(computeNextOrderNumber([])).toBe('PED-0001');
    expect(
      computeNextOrderNumber([
        { orderNumber: 'PED-0002' },
        { orderNumber: 'PED-0010' },
        { orderNumber: 'PED-0005' },
      ])
    ).toBe('PED-0011');
  });
});

import { describe, expect, test } from 'vitest';
import { printers } from './mockData';

describe('Lista de impressoras', () => {
  test('possui IDs únicos', () => {
    const ids = printers.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('inclui a Kobra S1 V2 Combo como padrão', () => {
    expect(printers[0].id).toBe('kobras1v2combo');
  });

  test('todas (exceto personalizada) têm potência positiva', () => {
    printers
      .filter((p) => p.id !== 'custom')
      .forEach((p) => expect(p.powerW).toBeGreaterThan(0));
  });

  test('mantém a opção personalizada por último', () => {
    expect(printers[printers.length - 1].id).toBe('custom');
  });
});

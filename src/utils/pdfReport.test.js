import { describe, expect, test } from 'vitest';
import { buildSaleEntry } from './salesReport.js';
import { generateClientReportPdfString } from './pdfReport.js';

describe('pdfReport utils', () => {
  test('gera estrutura PDF 1.4 válida sem expor custos internos', () => {
    const entry = buildSaleEntry({
      id: 1,
      name: 'Suporte Fone',
      quantity: 2,
      printerName: 'Anycubic Kobra S1 V2 Combo (ACE 2 Pro)',
      powerW: 280,
      filamentBrandName: 'Voolt3D',
      filamentTypeName: 'PLA',
      filamentPriceKg: 110,
      printWeightGrams: 100,
      printTimeHours: 2,
      printTimeMinutes: 30,
      energyTariff: 1.15,
      machineDepreciationRate: 1.5,
      failureRate: 5,
      profitMargin: 100,
      additionalItems: [
        { id: 1, description: 'Parafuso M3', quantity: '2', unitPrice: '1.50' },
      ],
      costs: {
        filamentCost: 11,
        energyCost: 0.81,
        machineCost: 3.75,
        totalProductionCost: 15.56,
        additionalItemsTotal: 3,
        profitValue: 17.12,
        baseSuggestedPrice: 32.68,
        suggestedPrice: 35.68,
      },
    });

    const pdf = generateClientReportPdfString({
      entries: [entry],
      clientName: 'Maria',
      dateStr: '16/12/2026',
    });

    expect(pdf.startsWith('%PDF-1.4\n')).toBe(true);
    expect(pdf.endsWith('%%EOF')).toBe(true);
    expect(pdf).toContain('F\\352nix');
    expect(pdf).toContain('Suporte Fone');
    expect(pdf).toContain('Parafuso M3');
    expect(pdf).toContain('200 grs');
    expect(pdf).toContain('2h 30m');
    expect(pdf).toContain('Totais');
    expect(pdf).toContain('400 grs');
    expect(pdf).toContain('5h 00m');
    expect(pdf).toContain('71,36');
    expect(pdf).not.toMatch(/Custo|Lucro|Energia|Deprecia/i);
  });

  test('gera PDF personalizado com empresa, logo JPEG e observações sem mencionar Fênix', () => {
    const entry = buildSaleEntry({
      id: 1,
      name: 'Peça Custom',
      quantity: 1,
      additionalItems: [],
      costs: {
        baseSuggestedPrice: 50,
        additionalItemsTotal: 0,
        suggestedPrice: 50,
      },
    });

    const pdf = generateClientReportPdfString({
      entries: [entry],
      clientName: 'Carlos',
      dateStr: '16/12/2026',
      sellerProfile: {
        businessName: 'Ateliê 3D Brasil',
        phone: '(21) 98888-7777',
        contact: '@atelie3d',
        notes: 'Entrega em 3 dias úteis.',
        logoDataUrl:
          'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==',
        logoWidth: 1,
        logoHeight: 1,
      },
    });

    expect(pdf.startsWith('%PDF-1.4\n')).toBe(true);
    expect(pdf.endsWith('%%EOF')).toBe(true);
    expect(pdf).toContain('/Filter /DCTDecode');
    expect(pdf).toContain('Ateli\\352 3D Brasil');
    expect(pdf).toContain('Entrega em 3 dias');
    expect(pdf).not.toContain('F\\352nix');
  });
});

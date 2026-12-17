import { describe, expect, test } from 'vitest';
import {
  buildSaleEntry,
  generateClientReportText,
  generatePrintableReportHtml,
  generateSellerCsv,
  generateSellerReportText,
  groupEntriesByClient,
  summarizeSalesEntries,
} from './salesReport';

const sampleEntry = buildSaleEntry({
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

describe('salesReport utils', () => {
  test('consolida totais multiplicando pela quantidade', () => {
    const summary = summarizeSalesEntries([sampleEntry]);

    expect(summary.totalUnits).toBe(2);
    expect(summary.totalWeightGrams).toBe(200);
    expect(summary.totalPrintMinutes).toBe(300);
    expect(summary.totalFilamentCost).toBeCloseTo(22, 2);
    expect(summary.totalAdditionalItems).toBeCloseTo(6, 2);
    expect(summary.totalSalePrice).toBeCloseTo(71.36, 2);
  });

  test('relatório do cliente discrimina peça e adicionais com preço de venda sem expor custos', () => {
    const text = generateClientReportText({
      entries: [sampleEntry],
      clientName: 'Maria',
      dateStr: '16/12/2026',
    });
    const html = generatePrintableReportHtml({
      type: 'client',
      entries: [sampleEntry],
      clientName: 'Maria',
      dateStr: '16/12/2026',
    });

    expect(text).toContain('Suporte Fone (2x · 200 grs · 2h 30m/un.)');
    expect(text).toContain('32,68');
    expect(text).toContain('65,36');
    expect(text).toContain('Parafuso M3 (4x)');
    expect(text).toContain('1,50');
    expect(text).toContain('6,00');
    expect(text).toContain('Totais: 2 peças | Filamento: 400 grs | Tempo: 5h 00m');
    expect(text).toContain('71,36');
    expect(text).not.toMatch(/Custo|Lucro|Energia|Depreciação/i);

    expect(html).toContain('Valor Total');
    expect(html).toContain('Total a Pagar');
    expect(html).toContain('Parafuso M3');
    expect(html).toContain('200 grs');
    expect(html).toContain('2h 30m');
    expect(html).toContain('65,36');
    expect(html).toContain('6,00');
    expect(html).toContain('Totais');
    expect(html).toContain('71,36');
    expect(html).toContain('400 grs');
    expect(html).toContain('5h 00m');
    expect(html).not.toMatch(/Material|Energia|Máquina|Lucro/i);
  });

  test('relatório do vendedor exibe todos os custos, adicionais e lucro', () => {
    const text = generateSellerReportText({
      entries: [sampleEntry],
      clientName: 'Maria',
      dateStr: '16/12/2026',
    });
    const csv = generateSellerCsv({
      entries: [sampleEntry],
      clientName: 'Maria',
      dateStr: '16/12/2026',
    });
    const html = generatePrintableReportHtml({
      type: 'seller',
      entries: [sampleEntry],
      clientName: 'Maria',
      dateStr: '16/12/2026',
    });

    expect(text).toContain('Relatório Interno do Vendedor');
    expect(text).toContain('Total de Filamento Gasto: 200 g');
    expect(text).toContain('Total de Horas de Impressão: 5h 00min');
    expect(text).toContain('Material:');
    expect(text).toContain('Energia:');
    expect(text).toContain('Parafuso M3');
    expect(text).toContain('Lucro Líquido Total:');

    expect(csv).toContain('Custo Material (R$)');
    expect(csv).toContain('"TOTAL GERAL";"2";"";"";"200";"5h 00min"');

    expect(html).toContain('Custo de Produção');
    expect(html).toContain('Filamento Gasto');
    expect(html).toContain('200 g');
    expect(html).toContain('Tempo de Impressão');
    expect(html).toContain('5h 00min');
    expect(html).toContain('Lucro Líquido Total');
  });

  test('substitui marca padrão pelos dados personalizados do vendedor quando informados', () => {
    const customProfile = {
      businessName: 'Studio Maker 3D',
      phone: '(11) 99999-8888',
      contact: '@studiomaker3d',
      document: '12.345.678/0001-90',
      notes: 'Válido por 7 dias.',
      logoDataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==',
    };

    const text = generateClientReportText({
      entries: [sampleEntry],
      clientName: 'Maria',
      dateStr: '16/12/2026',
      sellerProfile: customProfile,
    });
    const html = generatePrintableReportHtml({
      type: 'client',
      entries: [sampleEntry],
      clientName: 'Maria',
      dateStr: '16/12/2026',
      sellerProfile: customProfile,
    });

    expect(text).toContain('Studio Maker 3D');
    expect(text).toContain('(11) 99999-8888');
    expect(text).toContain('Obs.: Válido por 7 dias.');
    expect(text).not.toContain('Fênix Calc - 3D');

    expect(html).toContain('Studio Maker 3D');
    expect(html).toContain(customProfile.logoDataUrl);
    expect(html).toContain('Válido por 7 dias.');
    expect(html).not.toContain('Fênix <em>Calc - 3D</em>');
  });

  test('agrupa entradas por cliente sem misturar orçamentos e preserva cliente no CSV', () => {
    const entryMaria = buildSaleEntry({
      id: 1,
      name: 'Vaso Espiral',
      clientName: 'Maria',
      quantity: 1,
      additionalItems: [],
      costs: { baseSuggestedPrice: 40, additionalItemsTotal: 0, suggestedPrice: 40 },
    });
    const entryJoao = buildSaleEntry({
      id: 2,
      name: 'Suporte Controle',
      clientName: 'João',
      quantity: 1,
      additionalItems: [],
      costs: { baseSuggestedPrice: 55, additionalItemsTotal: 0, suggestedPrice: 55 },
    });

    const groups = groupEntriesByClient([entryMaria, entryJoao]);
    expect(groups).toHaveLength(2);
    expect(groups[0].clientName).toBe('Maria');
    expect(groups[1].clientName).toBe('João');

    const mariaText = generateClientReportText({
      entries: groups[0].entries,
      clientName: groups[0].clientName,
      dateStr: '16/12/2026',
    });
    expect(mariaText).toContain('Vaso Espiral');
    expect(mariaText).not.toContain('Suporte Controle');

    const csv = generateSellerCsv({
      entries: [entryMaria, entryJoao],
      clientName: 'Todos os clientes',
      dateStr: '16/12/2026',
    });
    expect(csv).toContain('"Maria";"Vaso Espiral"');
    expect(csv).toContain('"João";"Suporte Controle"');
  });

  test('buildSaleEntry preserva IDs de impressora, filamento e tarifa para edição completa', () => {
    const entry = buildSaleEntry({
      id: 10,
      name: 'Engrenagem',
      clientName: 'Lucas',
      quantity: 3,
      printerId: 'kobras1v2combo',
      printerName: 'Anycubic Kobra S1 V2 Combo (ACE 2 Pro)',
      powerW: 280,
      filamentBrandId: 'esun',
      filamentBrandName: 'Esun',
      filamentTypeId: 'petg',
      filamentTypeName: 'PETG',
      selectedUF: 'SP',
      selectedDistribuidora: 'ENEL SP',
      costs: { baseSuggestedPrice: 20, suggestedPrice: 20 },
    });

    expect(entry.printerId).toBe('kobras1v2combo');
    expect(entry.filamentBrandId).toBe('esun');
    expect(entry.filamentTypeId).toBe('petg');
    expect(entry.selectedUF).toBe('SP');
    expect(entry.selectedDistribuidora).toBe('ENEL SP');
  });

  test('generatePrintableReportHtml inclui imagem anexada nos modos fit e new-page', () => {
    const dataUrl =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

    const htmlFit = generatePrintableReportHtml({
      type: 'client',
      entries: [sampleEntry],
      clientName: 'Maria',
      dateStr: '17/12/2026',
      attachmentImage: { dataUrl, fitMode: 'fit' },
    });
    expect(htmlFit).toContain('class="attachment-section fit-page"');
    expect(htmlFit).toContain(dataUrl);

    const htmlNewPage = generatePrintableReportHtml({
      type: 'seller',
      entries: [sampleEntry],
      clientName: 'Maria',
      dateStr: '17/12/2026',
      attachmentImage: { dataUrl, fitMode: 'new-page' },
    });
    expect(htmlNewPage).toContain('class="attachment-section new-page"');
    expect(htmlNewPage).toContain(dataUrl);

    const htmlNoImg = generatePrintableReportHtml({
      type: 'client',
      entries: [sampleEntry],
      clientName: 'Maria',
      dateStr: '17/12/2026',
      attachmentImage: null,
    });
    expect(htmlNoImg).not.toContain('class="attachment-section');
  });
});

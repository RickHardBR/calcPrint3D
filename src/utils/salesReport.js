import { calculateAdditionalItemTotal } from './additionalItems.js';
import {
  getReportBrandName,
  hasCustomBranding,
  isSafeImageDataUrl,
} from './sellerProfile.js';

const buildSellerMetaParts = (sellerProfile = {}) => {
  const parts = [];
  if ((sellerProfile.phone || '').trim()) parts.push(sellerProfile.phone.trim());
  if ((sellerProfile.contact || '').trim()) parts.push(sellerProfile.contact.trim());
  if ((sellerProfile.document || '').trim()) parts.push(`Doc.: ${sellerProfile.document.trim()}`);
  return parts;
};

/**
 * Formata um valor numérico como moeda brasileira (BRL).
 */
export const formatCurrency = (val) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(val) || 0);

/**
 * Formata peso em gramas (e exibe o equivalente em kg a partir de 1000 g).
 */
export const formatWeight = (grams) => {
  const g = Math.max(0, Number(grams) || 0);
  const gFormatted = new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: 1,
  }).format(g);

  if (g >= 1000) {
    const kg = (g / 1000).toFixed(2).replace('.', ',');
    return `${gFormatted} g (${kg} kg)`;
  }

  return `${gFormatted} g`;
};

/**
 * Formata uma duração em minutos no formato "Xh YYmin".
 */
export const formatPrintDuration = (totalMinutes) => {
  const mins = Math.round(Math.max(0, Number(totalMinutes) || 0));
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return `${hours}h ${String(rem).padStart(2, '0')}min`;
};

/**
 * Formata peso de filamento exibido no relatório do cliente ("X grs").
 * Para usuários comuns o multiplicador é 1; para o admin pode ser 2.
 */
export const formatClientWeight = (grams, multiplier = 1) => {
  const safeMult = Number.isFinite(Number(multiplier)) && Number(multiplier) > 0 ? Number(multiplier) : 1;
  const g = Math.max(0, Number(grams) || 0) * safeMult;
  const gFormatted = new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: 1,
  }).format(g);
  return `${gFormatted} grs`;
};

/**
 * Formata duração total de impressão para o resumo final do cliente ("Xh YYm").
 */
export const formatClientDuration = (totalMinutes) => {
  const mins = Math.round(Math.max(0, Number(totalMinutes) || 0));
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return `${hours}h ${String(rem).padStart(2, '0')}m`;
};

/**
 * Escapa caracteres especiais HTML para evitar injeção ao montar documento de impressão.
 */
export const escapeHtml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatDecimal = (val) => (Number(val) || 0).toFixed(2).replace('.', ',');

const sanitizeCsvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

/**
 * Monta um registro completo de peça/item de venda a partir do cálculo atual.
 */
export const buildSaleEntry = ({
  id,
  name,
  clientName = '',
  quantity,
  printerId = '',
  printerName,
  powerW,
  filamentBrandId = '',
  filamentBrandName,
  filamentTypeId = '',
  filamentTypeName,
  filamentPriceKg,
  printWeightGrams,
  printTimeHours,
  printTimeMinutes,
  selectedUF = '',
  selectedDistribuidora = '',
  energyTariff,
  machineDepreciationRate,
  failureRate,
  profitMargin,
  additionalItems = [],
  costs = {},
}) => {
  const qty = Math.max(1, parseInt(quantity, 10) || 1);
  const cleanName = (name || '').trim() || 'Peça 3D';

  const normalizedExtras = additionalItems
    .map((item) => {
      const itemQty = Math.max(0, parseFloat(item?.quantity) || 0);
      const unitPrice = Math.max(0, parseFloat(item?.unitPrice) || 0);
      const total = calculateAdditionalItemTotal(item);
      return {
        description: (item?.description || '').trim(),
        quantity: itemQty,
        unitPrice,
        total,
      };
    })
    .filter((item) => item.description !== '' || item.total > 0);

  const suggestedPrice = Number(costs.suggestedPrice) || 0;
  const additionalItemsTotal = Number(costs.additionalItemsTotal) || 0;
  const baseSalePrice =
    costs.baseSuggestedPrice !== undefined
      ? Number(costs.baseSuggestedPrice) || 0
      : Math.max(0, suggestedPrice - additionalItemsTotal);

  const unitCosts = {
    filamentCost: Number(costs.filamentCost) || 0,
    energyCost: Number(costs.energyCost) || 0,
    machineCost: Number(costs.machineCost) || 0,
    totalProductionCost: Number(costs.totalProductionCost) || 0,
    additionalItemsTotal,
    profitValue: Number(costs.profitValue) || 0,
    baseSalePrice,
    suggestedPrice,
  };

  const totals = {
    filamentCost: unitCosts.filamentCost * qty,
    energyCost: unitCosts.energyCost * qty,
    machineCost: unitCosts.machineCost * qty,
    totalProductionCost: unitCosts.totalProductionCost * qty,
    additionalItemsTotal: unitCosts.additionalItemsTotal * qty,
    profitValue: unitCosts.profitValue * qty,
    baseSalePrice: unitCosts.baseSalePrice * qty,
    salePrice: unitCosts.suggestedPrice * qty,
  };

  return {
    id,
    name: cleanName,
    clientName: (clientName || '').trim(),
    quantity: qty,
    printerId: printerId || '',
    printerName: printerName || '-',
    powerW: Number(powerW) || 0,
    filamentBrandId: filamentBrandId || '',
    filamentBrandName: filamentBrandName || '-',
    filamentTypeId: filamentTypeId || '',
    filamentTypeName: filamentTypeName || '-',
    filamentPriceKg: Number(filamentPriceKg) || 0,
    printWeightGrams: Number(printWeightGrams) || 0,
    printTimeHours: Number(printTimeHours) || 0,
    printTimeMinutes: Number(printTimeMinutes) || 0,
    selectedUF: selectedUF || '',
    selectedDistribuidora: selectedDistribuidora || '',
    energyTariff: Number(energyTariff) || 0,
    machineDepreciationRate: Number(machineDepreciationRate) || 0,
    failureRate: Number(failureRate) || 0,
    profitMargin: Number(profitMargin) || 0,
    additionalItems: normalizedExtras,
    unitCosts,
    totals,
  };
};

export const NO_CLIENT_KEY = '__sem_cliente__';

/**
 * Retorna uma chave normalizada para agrupar itens pelo cliente (sem diferenciar maiúsculas/minúsculas).
 */
export const getEntryClientKey = (entry) => {
  const clean = (entry?.clientName || '').trim();
  return clean ? clean.toLowerCase() : NO_CLIENT_KEY;
};

/**
 * Retorna o rótulo legível do cliente de um item da lista de venda.
 */
export const getEntryClientLabel = (entry) =>
  (entry?.clientName || '').trim() || 'Avulso / Sem cliente';

/**
 * Agrupa itens de venda por cliente preservando a ordem de inserção.
 */
export const groupEntriesByClient = (entries = []) => {
  const groupsMap = new Map();

  entries.forEach((entry) => {
    const key = getEntryClientKey(entry);
    const existing = groupsMap.get(key);
    const salePrice = Number(entry?.totals?.salePrice) || 0;

    if (existing) {
      existing.entries.push(entry);
      existing.totalSalePrice += salePrice;
    } else {
      const cleanName = (entry?.clientName || '').trim();
      groupsMap.set(key, {
        key,
        label: cleanName || 'Avulso / Sem cliente',
        clientName: key === NO_CLIENT_KEY ? '' : cleanName,
        entries: [entry],
        totalSalePrice: salePrice,
      });
    }
  });

  return Array.from(groupsMap.values());
};

/**
 * Consolida os totais de uma lista de itens de venda.
 */
export const summarizeSalesEntries = (entries = []) =>
  entries.reduce(
    (acc, entry) => {
      const totals = entry.totals || {};
      const qty = Number(entry.quantity) || 1;
      const prod = Number(totals.totalProductionCost) || 0;
      const extra = Number(totals.additionalItemsTotal) || 0;
      const entryWeight = (Number(entry.printWeightGrams) || 0) * qty;
      const entryMinutes =
        ((Number(entry.printTimeHours) || 0) * 60 + (Number(entry.printTimeMinutes) || 0)) * qty;

      return {
        totalUnits: acc.totalUnits + (Number(entry.quantity) || 0),
        totalWeightGrams: acc.totalWeightGrams + entryWeight,
        totalPrintMinutes: acc.totalPrintMinutes + entryMinutes,
        totalFilamentCost: acc.totalFilamentCost + (Number(totals.filamentCost) || 0),
        totalEnergyCost: acc.totalEnergyCost + (Number(totals.energyCost) || 0),
        totalMachineCost: acc.totalMachineCost + (Number(totals.machineCost) || 0),
        totalProductionCost: acc.totalProductionCost + prod,
        totalAdditionalItems: acc.totalAdditionalItems + extra,
        totalAllCosts: acc.totalAllCosts + prod + extra,
        totalProfit: acc.totalProfit + (Number(totals.profitValue) || 0),
        totalSalePrice: acc.totalSalePrice + (Number(totals.salePrice) || 0),
      };
    },
    {
      totalUnits: 0,
      totalWeightGrams: 0,
      totalPrintMinutes: 0,
      totalFilamentCost: 0,
      totalEnergyCost: 0,
      totalMachineCost: 0,
      totalProductionCost: 0,
      totalAdditionalItems: 0,
      totalAllCosts: 0,
      totalProfit: 0,
      totalSalePrice: 0,
    }
  );

/**
 * Retorna o preço unitário de venda da peça base (com fallback para registros antigos no localStorage).
 */
export const getEntryUnitBaseSalePrice = (entry) =>
  entry?.unitCosts?.baseSalePrice ??
  Math.max(
    0,
    (Number(entry?.unitCosts?.suggestedPrice) || 0) -
      (Number(entry?.unitCosts?.additionalItemsTotal) || 0)
  );

/**
 * Retorna o subtotal de venda da peça base (com fallback para registros antigos no localStorage).
 */
export const getEntryTotalBaseSalePrice = (entry) =>
  entry?.totals?.baseSalePrice ??
  Math.max(
    0,
    (Number(entry?.totals?.salePrice) || 0) -
      (Number(entry?.totals?.additionalItemsTotal) || 0)
  );

/**
 * Copia texto para a área de transferência com fallback para ambientes HTTP sem navigator.clipboard.
 */
export const copyTextToClipboard = async (text) => {
  try {
    if (typeof navigator !== 'undefined' && navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Tenta fallback clássico abaixo
  }

  if (typeof document === 'undefined') return false;

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.left = '-9999px';

  try {
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    return Boolean(document.execCommand('copy'));
  } catch {
    return false;
  } finally {
    if (textarea.parentNode) {
      textarea.parentNode.removeChild(textarea);
    }
  }
};

/**
 * Gera o texto do relatório para o cliente (discriminando itens com preços de venda, sem custos internos).
 */
export const generateClientReportText = ({
  entries = [],
  clientName = '',
  orderNumber = '',
  dateStr = '',
  sellerProfile = {},
  clientFilamentMultiplier = 1,
}) => {
  const summary = summarizeSalesEntries(entries);
  const brandName = getReportBrandName(sellerProfile);
  const metaParts = buildSellerMetaParts(sellerProfile);
  const lines = [
    `${brandName} — Orçamento / Lista de Venda`,
    `Data: ${dateStr || new Date().toLocaleDateString('pt-BR')}`,
  ];

  if (orderNumber.trim()) {
    lines.push(`Pedido: ${orderNumber.trim()}`);
  }

  if (metaParts.length > 0) {
    lines.push(`Contato: ${metaParts.join(' | ')}`);
  }

  if (clientName.trim()) {
    lines.push(`Cliente: ${clientName.trim()}`);
  }

  lines.push('');
  entries.forEach((entry, idx) => {
    const hasExtras = Array.isArray(entry.additionalItems) && entry.additionalItems.length > 0;
    const unitPrice = hasExtras
      ? getEntryUnitBaseSalePrice(entry)
      : Number(entry.unitCosts?.suggestedPrice) || 0;
    const subtotalPrice = hasExtras
      ? getEntryTotalBaseSalePrice(entry)
      : Number(entry.totals?.salePrice) || 0;

    const entryWeight = formatClientWeight(entry.printWeightGrams, clientFilamentMultiplier);
    const entryTime = formatClientDuration(
      (Number(entry.printTimeHours) || 0) * 60 + (Number(entry.printTimeMinutes) || 0)
    );

    lines.push(
      `${idx + 1}. ${entry.name} (${entry.quantity}x · ${entryWeight} · ${entryTime}/un.) — Unit.: ${formatCurrency(
        unitPrice
      )} | Total: ${formatCurrency(subtotalPrice)}`
    );
    if (hasExtras) {
      entry.additionalItems.forEach((ex) => {
        const exQty = (Number(ex.quantity) || 0) * (Number(entry.quantity) || 1);
        const exSubtotal = (Number(ex.total) || 0) * (Number(entry.quantity) || 1);
        lines.push(
          `   • ${ex.description || 'Item adicional'} (${exQty}x) — Unit.: ${formatCurrency(
            ex.unitPrice
          )} | Total: ${formatCurrency(exSubtotal)}`
        );
      });
    }
  });

  lines.push('');
  lines.push(
    `Totais: ${summary.totalUnits} ${
      summary.totalUnits === 1 ? 'peça' : 'peças'
    } | Filamento: ${formatClientWeight(summary.totalWeightGrams, clientFilamentMultiplier)} | Tempo: ${formatClientDuration(
      summary.totalPrintMinutes
    )}`
  );
  lines.push(`TOTAL A PAGAR: ${formatCurrency(summary.totalSalePrice)}`);

  if ((sellerProfile.notes || '').trim()) {
    lines.push('');
    lines.push(`Obs.: ${sellerProfile.notes.trim()}`);
  }

  return lines.join('\n');
};

/**
 * Gera o texto detalhado para o vendedor (com todos os custos e lucro).
 */
export const generateSellerReportText = ({
  entries = [],
  clientName = '',
  orderNumber = '',
  dateStr = '',
  sellerProfile = {},
}) => {
  const summary = summarizeSalesEntries(entries);
  const brandName = getReportBrandName(sellerProfile);
  const metaParts = buildSellerMetaParts(sellerProfile);
  const lines = [
    `${brandName} — Relatório Interno do Vendedor`,
    `Data: ${dateStr || new Date().toLocaleDateString('pt-BR')}`,
  ];

  if (orderNumber.trim()) {
    lines.push(`Pedido: ${orderNumber.trim()}`);
  }

  if (metaParts.length > 0) {
    lines.push(`Emissor: ${metaParts.join(' | ')}`);
  }

  if (clientName.trim()) {
    lines.push(`Cliente: ${clientName.trim()}`);
  }

  lines.push('');
  entries.forEach((entry, idx) => {
    const clientTag = entry.clientName ? ` · Cliente: ${entry.clientName}` : '';
    lines.push(`${idx + 1}. ${entry.name} (${entry.quantity}x)${clientTag}`);
    lines.push(
      `   Equipamento: ${entry.printerName} (${entry.powerW} W) | Filamento: ${entry.filamentBrandName} ${entry.filamentTypeName} (${formatCurrency(entry.filamentPriceKg)}/kg)`
    );
    lines.push(
      `   Fatiamento: ${entry.printWeightGrams}g | ${entry.printTimeHours}h ${entry.printTimeMinutes}min | Tarifa: ${formatCurrency(entry.energyTariff)}/kWh | Deprec.: ${formatCurrency(entry.machineDepreciationRate)}/h | Falha: ${entry.failureRate}% | Margem: ${entry.profitMargin}%`
    );
    lines.push(
      `   Custos Totais — Material: ${formatCurrency(entry.totals.filamentCost)} | Energia: ${formatCurrency(entry.totals.energyCost)} | Máquina: ${formatCurrency(entry.totals.machineCost)} | Produção: ${formatCurrency(entry.totals.totalProductionCost)}`
    );
    if (entry.additionalItems.length > 0) {
      const extrasDesc = entry.additionalItems
        .map(
          (ex) =>
            `${ex.description || 'Item'} (${ex.quantity}x ${formatCurrency(ex.unitPrice)} = ${formatCurrency(ex.total)})`
        )
        .join('; ');
      lines.push(
        `   Itens Adicionais (Total ${formatCurrency(entry.totals.additionalItemsTotal)}): ${extrasDesc}`
      );
    }
    lines.push(
      `   Lucro Líquido: ${formatCurrency(entry.totals.profitValue)} | Venda Unit.: ${formatCurrency(entry.unitCosts.suggestedPrice)} | Total Vendido: ${formatCurrency(entry.totals.salePrice)}`
    );
    lines.push('');
  });

  lines.push('=== CONSOLIDADO GERAL DA VENDA ===');
  lines.push(`Total de Peças: ${summary.totalUnits}`);
  lines.push(`Total de Filamento Gasto: ${formatWeight(summary.totalWeightGrams)}`);
  lines.push(`Total de Horas de Impressão: ${formatPrintDuration(summary.totalPrintMinutes)}`);
  lines.push(`Material: ${formatCurrency(summary.totalFilamentCost)}`);
  lines.push(`Energia: ${formatCurrency(summary.totalEnergyCost)}`);
  lines.push(`Máquina (Depreciação): ${formatCurrency(summary.totalMachineCost)}`);
  lines.push(`Custo Total de Produção: ${formatCurrency(summary.totalProductionCost)}`);
  lines.push(`Itens Adicionais: ${formatCurrency(summary.totalAdditionalItems)}`);
  lines.push(`Custo Geral (Produção + Adicionais): ${formatCurrency(summary.totalAllCosts)}`);
  lines.push(`Lucro Líquido Total: ${formatCurrency(summary.totalProfit)}`);
  lines.push(`Total Vendido: ${formatCurrency(summary.totalSalePrice)}`);

  return lines.join('\n');
};

/**
 * Gera string CSV (padrão Excel PT-BR com BOM e separador ;) para o relatório do vendedor.
 */
export const generateSellerCsv = ({ entries = [], clientName = '', dateStr = '' }) => {
  const summary = summarizeSalesEntries(entries);
  const date = dateStr || new Date().toLocaleDateString('pt-BR');
  const client = clientName.trim() || '-';

  const headers = [
    'Data',
    'Cliente',
    'Peça',
    'Quantidade',
    'Impressora',
    'Filamento',
    'Peso (g)',
    'Tempo',
    'Custo Material (R$)',
    'Custo Energia (R$)',
    'Custo Máquina (R$)',
    'Custo Produção (R$)',
    'Itens Adicionais (R$)',
    'Custo Geral (R$)',
    'Lucro Líquido (R$)',
    'Preço Unit. Venda (R$)',
    'Total Venda (R$)',
  ];

  const rows = entries.map((entry) => {
    const qty = Number(entry.quantity) || 1;
    const totalEntryWeight = (Number(entry.printWeightGrams) || 0) * qty;
    const totalEntryMinutes =
      ((Number(entry.printTimeHours) || 0) * 60 + (Number(entry.printTimeMinutes) || 0)) * qty;
    const custoGeral = entry.totals.totalProductionCost + entry.totals.additionalItemsTotal;
    return [
      date,
      entry.clientName || client,
      entry.name,
      entry.quantity,
      `${entry.printerName} (${entry.powerW} W)`,
      `${entry.filamentBrandName} ${entry.filamentTypeName}`,
      totalEntryWeight,
      formatPrintDuration(totalEntryMinutes),
      formatDecimal(entry.totals.filamentCost),
      formatDecimal(entry.totals.energyCost),
      formatDecimal(entry.totals.machineCost),
      formatDecimal(entry.totals.totalProductionCost),
      formatDecimal(entry.totals.additionalItemsTotal),
      formatDecimal(custoGeral),
      formatDecimal(entry.totals.profitValue),
      formatDecimal(entry.unitCosts.suggestedPrice),
      formatDecimal(entry.totals.salePrice),
    ]
      .map(sanitizeCsvCell)
      .join(';');
  });

  const totalRow = [
    date,
    client,
    'TOTAL GERAL',
    summary.totalUnits,
    '',
    '',
    summary.totalWeightGrams,
    formatPrintDuration(summary.totalPrintMinutes),
    formatDecimal(summary.totalFilamentCost),
    formatDecimal(summary.totalEnergyCost),
    formatDecimal(summary.totalMachineCost),
    formatDecimal(summary.totalProductionCost),
    formatDecimal(summary.totalAdditionalItems),
    formatDecimal(summary.totalAllCosts),
    formatDecimal(summary.totalProfit),
    '',
    formatDecimal(summary.totalSalePrice),
  ]
    .map(sanitizeCsvCell)
    .join(';');

  return `\uFEFF${[headers.map(sanitizeCsvCell).join(';'), ...rows, totalRow].join('\r\n')}`;
};

const FENIX_LOGO_SVG = `
<svg width="42" height="42" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="fc-p-flame" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FF8A2B"/>
      <stop offset="35%" stop-color="#FF6A1A"/>
      <stop offset="65%" stop-color="#D7263D"/>
      <stop offset="100%" stop-color="#1E3A8A"/>
    </linearGradient>
    <pattern id="fc-p-stripes" width="64" height="3" patternUnits="userSpaceOnUse">
      <rect width="64" height="2.15" fill="#fff"/>
    </pattern>
    <mask id="fc-p-layers"><rect width="64" height="64" fill="url(#fc-p-stripes)"/></mask>
    <path id="fc-p-wing" d="M32 18 C33.8 18 35 19.5 35 21.5 L36.5 26 C43 23 51 19.5 61 16 C57 24 50 30 42 33 C46 33.5 50 33 54 31.5 C50 38 44 41.5 38.5 42.5 C40 47 41 52 39 58 C37.5 55 35.5 53.5 34 53 C34.5 57 33.5 60 32 63 Z"/>
  </defs>
  <g fill="#1E3A8A">
    <rect x="26" y="1" width="12" height="1.8" rx="0.6"/>
    <rect x="26" y="3.6" width="12" height="1.8" rx="0.6"/>
    <rect x="26" y="6.2" width="12" height="1.8" rx="0.6"/>
    <rect x="31" y="8" width="2" height="2"/>
  </g>
  <rect x="27.5" y="10" width="9" height="4" rx="0.8" fill="#D7263D"/>
  <path d="M29.5 14 H34.5 L33 16.4 H31 Z" fill="#1E3A8A"/>
  <circle cx="32" cy="17" r="0.9" fill="#FF6A1A"/>
  <g mask="url(#fc-p-layers)" fill="url(#fc-p-flame)">
    <use href="#fc-p-wing"/>
    <use href="#fc-p-wing" transform="translate(64 0) scale(-1 1)"/>
  </g>
</svg>`;

/**
 * Gera HTML completo pronto para impressão / salvamento em PDF.
 */
export const generatePrintableReportHtml = ({
  type = 'client',
  entries = [],
  clientName = '',
  orderNumber = '',
  dateStr = '',
  sellerProfile = {},
  attachmentImage = null,
  clientFilamentMultiplier = 1,
}) => {
  const summary = summarizeSalesEntries(entries);
  const date = escapeHtml(dateStr || new Date().toLocaleDateString('pt-BR'));
  const cleanClient = clientName.trim();
  const cleanOrderNumber = orderNumber.trim();
  const isSeller = type === 'seller';
  const brandName = getReportBrandName(sellerProfile);
  const customBranding = hasCustomBranding(sellerProfile);
  const customLogo = isSafeImageDataUrl(sellerProfile?.logoDataUrl)
    ? sellerProfile.logoDataUrl
    : '';
  const metaParts = buildSellerMetaParts(sellerProfile);
  const cleanNotes = (sellerProfile?.notes || '').trim();
  const reportTitle = isSeller
    ? 'Relatório Interno do Vendedor'
    : 'Orçamento / Lista de Venda';

  const bodyContent = isSeller
    ? `
      <div class="cards">
        <div class="stat"><div class="stat-label">Total Vendido</div><div class="stat-val green">${escapeHtml(formatCurrency(summary.totalSalePrice))}</div></div>
        <div class="stat"><div class="stat-label">Custo de Produção</div><div class="stat-val blue">${escapeHtml(formatCurrency(summary.totalProductionCost))}</div></div>
        <div class="stat"><div class="stat-label">Itens Adicionais</div><div class="stat-val">${escapeHtml(formatCurrency(summary.totalAdditionalItems))}</div></div>
        <div class="stat"><div class="stat-label">Lucro Líquido Total</div><div class="stat-val orange">${escapeHtml(formatCurrency(summary.totalProfit))}</div></div>
        <div class="stat"><div class="stat-label">Filamento Gasto</div><div class="stat-val">${escapeHtml(formatWeight(summary.totalWeightGrams))}</div></div>
        <div class="stat"><div class="stat-label">Tempo de Impressão</div><div class="stat-val">${escapeHtml(formatPrintDuration(summary.totalPrintMinutes))}</div></div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Peça / Especificações</th>
            <th class="num">Qtd.</th>
            <th class="num">Material</th>
            <th class="num">Energia</th>
            <th class="num">Máquina</th>
            <th class="num">Produção</th>
            <th class="num">Adicionais</th>
            <th class="num">Lucro</th>
            <th class="num">Venda</th>
          </tr>
        </thead>
        <tbody>
          ${entries
            .map((entry) => {
              const extrasHtml =
                entry.additionalItems.length > 0
                  ? `<div class="sub">Adicionais: ${entry.additionalItems
                      .map(
                        (ex) =>
                          `${escapeHtml(ex.description || 'Item')} (${escapeHtml(ex.quantity)}x ${escapeHtml(formatCurrency(ex.unitPrice))} = ${escapeHtml(formatCurrency(ex.total))})`
                      )
                      .join(', ')}</div>`
                  : '';
              return `
                <tr>
                  <td>
                    <strong>${escapeHtml(entry.name)}</strong>
                    ${entry.clientName ? `<div class="sub"><strong>Cliente:</strong> ${escapeHtml(entry.clientName)}</div>` : ''}
                    <div class="sub">${escapeHtml(entry.printerName)} · ${escapeHtml(entry.filamentBrandName)} ${escapeHtml(entry.filamentTypeName)} · ${escapeHtml(entry.printWeightGrams)}g · ${escapeHtml(entry.printTimeHours)}h ${escapeHtml(entry.printTimeMinutes)}min</div>
                    ${extrasHtml}
                  </td>
                  <td class="num">${escapeHtml(entry.quantity)}</td>
                  <td class="num">${escapeHtml(formatCurrency(entry.totals.filamentCost))}</td>
                  <td class="num">${escapeHtml(formatCurrency(entry.totals.energyCost))}</td>
                  <td class="num">${escapeHtml(formatCurrency(entry.totals.machineCost))}</td>
                  <td class="num">${escapeHtml(formatCurrency(entry.totals.totalProductionCost))}</td>
                  <td class="num">${escapeHtml(formatCurrency(entry.totals.additionalItemsTotal))}</td>
                  <td class="num">${escapeHtml(formatCurrency(entry.totals.profitValue))}</td>
                  <td class="num"><strong>${escapeHtml(formatCurrency(entry.totals.salePrice))}</strong></td>
                </tr>
              `;
            })
            .join('')}
        </tbody>
      </table>
    `
    : `
      <table>
        <thead>
          <tr>
            <th>Item / Descrição</th>
            <th class="num">Filamento</th>
            <th class="num">Tempo</th>
            <th class="num">Qtd.</th>
            <th class="num">Valor Unit.</th>
            <th class="num">Valor Total</th>
          </tr>
        </thead>
        <tbody>
          ${entries
            .map((entry) => {
              const hasExtras =
                Array.isArray(entry.additionalItems) && entry.additionalItems.length > 0;
              const unitPrice = hasExtras
                ? getEntryUnitBaseSalePrice(entry)
                : Number(entry.unitCosts?.suggestedPrice) || 0;
              const subtotalPrice = hasExtras
                ? getEntryTotalBaseSalePrice(entry)
                : Number(entry.totals?.salePrice) || 0;
              const unitWeight = formatClientWeight(entry.printWeightGrams, clientFilamentMultiplier);
              const unitTime = formatClientDuration(
                (Number(entry.printTimeHours) || 0) * 60 +
                  (Number(entry.printTimeMinutes) || 0)
              );

              const extraRowsHtml = hasExtras
                ? entry.additionalItems
                    .map((ex) => {
                      const exQty = (Number(ex.quantity) || 0) * (Number(entry.quantity) || 1);
                      const exSubtotal = (Number(ex.total) || 0) * (Number(entry.quantity) || 1);
                      return `
                        <tr class="extra-row">
                          <td class="extra-indent">↳ ${escapeHtml(ex.description || 'Item adicional')}</td>
                          <td class="num">-</td>
                          <td class="num">-</td>
                          <td class="num">${escapeHtml(exQty)}</td>
                          <td class="num">${escapeHtml(formatCurrency(ex.unitPrice))}</td>
                          <td class="num">${escapeHtml(formatCurrency(exSubtotal))}</td>
                        </tr>
                      `;
                    })
                    .join('')
                : '';

              return `
                <tr>
                  <td>
                    <strong>${escapeHtml(entry.name)}</strong>
                  </td>
                  <td class="num">${escapeHtml(unitWeight)}</td>
                  <td class="num">${escapeHtml(unitTime)}</td>
                  <td class="num">${escapeHtml(entry.quantity)}</td>
                  <td class="num">${escapeHtml(formatCurrency(unitPrice))}</td>
                  <td class="num"><strong>${escapeHtml(formatCurrency(subtotalPrice))}</strong></td>
                </tr>
                ${extraRowsHtml}
              `;
            })
            .join('')}
        </tbody>
        <tfoot>
          <tr class="totals-row">
            <td><strong>Totais</strong></td>
            <td class="num"><strong>${escapeHtml(formatClientWeight(summary.totalWeightGrams, clientFilamentMultiplier))}</strong></td>
            <td class="num"><strong>${escapeHtml(formatClientDuration(summary.totalPrintMinutes))}</strong></td>
            <td class="num"><strong>${escapeHtml(summary.totalUnits)}</strong></td>
            <td class="num">—</td>
            <td class="num"><strong>${escapeHtml(formatCurrency(summary.totalSalePrice))}</strong></td>
          </tr>
        </tfoot>
      </table>
      <div class="total-box">
        <span>Total a Pagar</span>
        <strong>${escapeHtml(formatCurrency(summary.totalSalePrice))}</strong>
      </div>
      ${cleanNotes ? `<div class="notes-box"><strong>Observações:</strong> ${escapeHtml(cleanNotes)}</div>` : ''}
    `;

  const logoHtml = customLogo
    ? `<img class="custom-logo" src="${customLogo}" alt="${escapeHtml(brandName)}" />`
    : customBranding
      ? ''
      : FENIX_LOGO_SVG;

  const brandTitleHtml = customBranding
    ? `<div class="brand-title">${escapeHtml(brandName)}</div>`
    : '<div class="brand-title">Fênix <em>Calc - 3D</em></div>';

  const safeAttachmentUrl = isSafeImageDataUrl(attachmentImage?.dataUrl)
    ? attachmentImage.dataUrl
    : '';
  const attachmentClass =
    attachmentImage?.fitMode === 'new-page' ? 'new-page' : 'fit-page';
  const attachmentHtml = safeAttachmentUrl
    ? `<div class="attachment-section ${attachmentClass}"><img src="${safeAttachmentUrl}" alt="Imagem anexada ao relatório" /></div>`
    : '';

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(brandName)} · ${escapeHtml(reportTitle)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Inter', system-ui, sans-serif; color: #0f172a; background: #fff; padding: 32px; line-height: 1.45; }
    .top-bar { height: 4px; background: linear-gradient(100deg, #1E3A8A 0%, #D7263D 55%, #FF6A1A 100%); border-radius: 99px; margin-bottom: 20px; }
    .head { display: flex; justify-content: space-between; align-items: center; gap: 16px; border-bottom: 1px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 20px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .custom-logo { max-width: 72px; max-height: 48px; object-fit: contain; border-radius: 8px; }
    .brand-title { font-size: 20px; font-weight: 800; color: #0f172a; }
    .brand-title em { font-style: normal; color: #ff6b35; }
    .report-sub { font-size: 13px; color: #475569; margin-top: 2px; }
    .seller-meta { font-size: 12px; color: #64748b; margin-top: 3px; }
    .meta { text-align: right; font-size: 13px; color: #475569; }
    .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px; }
    .stat { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px; background: #f8fafc; }
    .stat-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: #64748b; font-weight: 600; }
    .stat-val { font-size: 17px; font-weight: 800; margin-top: 4px; color: #0f172a; }
    .stat-val.green { color: #059669; }
    .stat-val.blue { color: #1e3a8a; }
    .stat-val.orange { color: #ff6b35; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; }
    th { text-align: left; background: #f1f5f9; color: #334155; font-weight: 700; padding: 10px 12px; border-bottom: 2px solid #cbd5e1; }
    td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    th.num, td.num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
    .sub { font-size: 11.5px; color: #64748b; margin-top: 3px; }
    .extra-row td { background: #f8fafc; color: #334155; font-size: 12.5px; }
    .extra-indent { padding-left: 24px; }
    .totals-row td { background: #eef2f6; border-top: 2px solid #cbd5e1; border-bottom: none; font-weight: 700; color: #0f172a; }
    .total-box { background: linear-gradient(135deg, #10b981, #059669); color: #fff; border-radius: 10px; padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; }
    .total-box span { font-size: 16px; font-weight: 600; }
    .total-box strong { font-size: 24px; font-weight: 800; }
    .notes-box { margin-top: 14px; padding: 12px 14px; border-radius: 8px; background: #f8fafc; border: 1px solid #e2e8f0; font-size: 12.5px; color: #334155; }
    .attachment-section { margin-top: 20px; text-align: center; page-break-inside: avoid; break-inside: avoid; }
    .attachment-section.fit-page img { max-width: 100%; max-height: 320px; object-fit: contain; border-radius: 8px; border: 1px solid #e2e8f0; }
    .attachment-section.new-page { page-break-before: always; break-before: page; margin-top: 0; padding-top: 8px; }
    .attachment-section.new-page img { max-width: 100%; max-height: 92vh; object-fit: contain; border-radius: 8px; border: 1px solid #e2e8f0; }
    @media print { body { padding: 12px; } }
  </style>
</head>
<body>
  <div class="top-bar"></div>
  <div class="head">
    <div class="brand">
      ${logoHtml}
      <div>
        ${brandTitleHtml}
        <div class="report-sub">${escapeHtml(reportTitle)}</div>
        ${metaParts.length > 0 ? `<div class="seller-meta">${escapeHtml(metaParts.join(' · '))}</div>` : ''}
      </div>
    </div>
    <div class="meta">
      <div><strong>Data:</strong> ${date}</div>
      ${cleanOrderNumber ? `<div><strong>Pedido:</strong> ${escapeHtml(cleanOrderNumber)}</div>` : ''}
      ${cleanClient ? `<div><strong>Cliente:</strong> ${escapeHtml(cleanClient)}</div>` : ''}
    </div>
  </div>
  ${bodyContent}
  ${attachmentHtml}
</body>
</html>`;
};

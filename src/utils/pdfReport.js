import {
  formatClientDuration,
  formatClientWeight,
  formatCurrency,
  getEntryTotalBaseSalePrice,
  getEntryUnitBaseSalePrice,
  summarizeSalesEntries,
} from './salesReport.js';
import { getReportBrandName, hasCustomBranding } from './sellerProfile.js';

const WIN_ANSI_MAP = {
  0x20ac: 0x80,
  0x201a: 0x82,
  0x0192: 0x83,
  0x201e: 0x84,
  0x2026: 0x85,
  0x2020: 0x86,
  0x2021: 0x87,
  0x02c6: 0x88,
  0x2030: 0x89,
  0x0160: 0x8a,
  0x2039: 0x8b,
  0x0152: 0x8c,
  0x017d: 0x8e,
  0x2018: 0x91,
  0x2019: 0x92,
  0x201c: 0x93,
  0x201d: 0x94,
  0x2022: 0x95,
  0x2013: 0x96,
  0x2014: 0x97,
  0x02dc: 0x98,
  0x2122: 0x99,
  0x0161: 0x9a,
  0x203a: 0x9b,
  0x0153: 0x9c,
  0x017e: 0x9e,
  0x0178: 0x9f,
  0x21b3: 0x2d,
};

/**
 * Converte texto UTF-16 para string literal PDF 100% ASCII compatível com WinAnsiEncoding.
 */
export const encodeWinAnsiPdfString = (text) => {
  const input = String(text ?? '').replace(/\u00a0/g, ' ');
  let out = '';

  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    let byteCode;

    if (code >= 0x20 && code <= 0x7e) {
      byteCode = code;
    } else if (code >= 0xa0 && code <= 0xff) {
      byteCode = code;
    } else if (WIN_ANSI_MAP[code] !== undefined) {
      byteCode = WIN_ANSI_MAP[code];
    } else {
      byteCode = 0x3f;
    }

    if (byteCode === 0x5c || byteCode === 0x28 || byteCode === 0x29) {
      out += `\\${String.fromCharCode(byteCode)}`;
    } else if (byteCode >= 0x20 && byteCode <= 0x7e) {
      out += String.fromCharCode(byteCode);
    } else {
      out += `\\${byteCode.toString(8).padStart(3, '0')}`;
    }
  }

  return out;
};

const asciiToBytes = (str) => {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i += 1) {
    bytes[i] = str.charCodeAt(i) & 0xff;
  }
  return bytes;
};

const concatBytes = (chunks) => {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  chunks.forEach((c) => {
    result.set(c, offset);
    offset += c.length;
  });
  return result;
};

const extractJpegDimensions = (bytes) => {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let i = 2;
  while (i + 3 < bytes.length) {
    if (bytes[i] !== 0xff) {
      i += 1;
      continue;
    }
    const marker = bytes[i + 1];
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    const segLen = (bytes[i + 2] << 8) | bytes[i + 3];
    if (segLen < 2 || i + 2 + segLen > bytes.length) break;
    if (
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf)
    ) {
      if (i + 8 < bytes.length) {
        const height = (bytes[i + 5] << 8) | bytes[i + 6];
        const width = (bytes[i + 7] << 8) | bytes[i + 8];
        if (width > 0 && height > 0) return { width, height };
      }
    }
    i += 2 + segLen;
  }
  return null;
};

const decodeJpegDataUrl = (dataUrl, fallbackWidth = 0, fallbackHeight = 0) => {
  if (typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:image\/jpe?g;base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) return null;

  try {
    let bytes;
    if (typeof atob === 'function') {
      const bin = atob(match[1]);
      bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) {
        bytes[i] = bin.charCodeAt(i) & 0xff;
      }
    } else if (typeof Buffer !== 'undefined') {
      bytes = new Uint8Array(Buffer.from(match[1], 'base64'));
    } else {
      return null;
    }

    const parsedDims = extractJpegDimensions(bytes);
    const width = parsedDims?.width || Number(fallbackWidth) || 0;
    const height = parsedDims?.height || Number(fallbackHeight) || 0;
    if (width <= 0 || height <= 0) return null;

    return { bytes, width, height };
  } catch {
    return null;
  }
};

const truncateText = (text, maxChars) => {
  const clean = String(text ?? '').trim();
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, Math.max(0, maxChars - 3))}...`;
};

const wrapText = (text, maxChars) => {
  const clean = String(text ?? '').trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines = [];
  let current = '';

  words.forEach((word) => {
    if (!current) {
      current = word;
      return;
    }
    if (`${current} ${word}`.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  });
  if (current) lines.push(current);
  return lines;
};

const estimateTextWidth = (text, fontSize, isBold = false) => {
  const str = String(text ?? '');
  let units = 0;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if ('iIl1.,:;|! '.includes(ch)) units += 0.28;
    else if ('mwMW@%'.includes(ch)) units += 0.82;
    else if (ch >= 'A' && ch <= 'Z') units += 0.68;
    else units += 0.54;
  }
  return units * fontSize * (isBold ? 1.04 : 1);
};

const drawText = (cmds, { x, y, text, font = 'F1', size = 10, color = [0.06, 0.09, 0.16] }) => {
  const [r, g, b] = color;
  cmds.push(
    `BT /${font} ${size} Tf ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${encodeWinAnsiPdfString(text)}) Tj ET`
  );
};

const drawRightAlignedText = (cmds, { rightX, y, text, font = 'F1', size = 10, color }) => {
  const width = estimateTextWidth(text, size, font === 'F2');
  drawText(cmds, { x: rightX - width, y, text, font, size, color });
};

const drawRect = (cmds, { x, y, w, h, fill }) => {
  const [r, g, b] = fill;
  cmds.push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
};

const drawLine = (cmds, { x1, y1, x2, y2, color = [0.88, 0.91, 0.94], width = 0.75 }) => {
  const [r, g, b] = color;
  cmds.push(
    `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG ${width.toFixed(2)} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`
  );
};

/**
 * Gera os bytes binários de um documento PDF 1.4 válido para o orçamento do cliente.
 */
export const generateClientReportPdfBytes = ({
  entries = [],
  clientName = '',
  dateStr = '',
  sellerProfile = {},
  clientFilamentMultiplier = 1,
}) => {
  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  const MARGIN = 42;
  const CONTENT_W = PAGE_W - MARGIN * 2;
  const RIGHT_X = PAGE_W - MARGIN;
  const date = dateStr || new Date().toLocaleDateString('pt-BR');
  const cleanClient = clientName.trim();
  const summary = summarizeSalesEntries(entries);

  const customBranding = hasCustomBranding(sellerProfile);
  const brandName = getReportBrandName(sellerProfile);
  const jpegLogo = decodeJpegDataUrl(
    sellerProfile?.logoDataUrl,
    sellerProfile?.logoWidth,
    sellerProfile?.logoHeight
  );

  const sellerMetaParts = [];
  if ((sellerProfile?.phone || '').trim()) sellerMetaParts.push(sellerProfile.phone.trim());
  if ((sellerProfile?.contact || '').trim()) sellerMetaParts.push(sellerProfile.contact.trim());
  if ((sellerProfile?.document || '').trim()) {
    sellerMetaParts.push(`Doc.: ${sellerProfile.document.trim()}`);
  }
  const sellerMetaLine = sellerMetaParts.join(' | ');
  const notesLines = wrapText((sellerProfile?.notes || '').trim(), 86);

  const rows = [];
  entries.forEach((entry) => {
    const hasExtras = Array.isArray(entry.additionalItems) && entry.additionalItems.length > 0;
    const unitPrice = hasExtras
      ? getEntryUnitBaseSalePrice(entry)
      : Number(entry.unitCosts?.suggestedPrice) || 0;
    const subtotalPrice = hasExtras
      ? getEntryTotalBaseSalePrice(entry)
      : Number(entry.totals?.salePrice) || 0;

    const unitWeight = formatClientWeight(entry.printWeightGrams, clientFilamentMultiplier);
    const unitTime = formatClientDuration(
      (Number(entry.printTimeHours) || 0) * 60 + (Number(entry.printTimeMinutes) || 0)
    );

    rows.push({
      isExtra: false,
      label: truncateText(entry.name || 'Peça 3D', 30),
      weight: unitWeight,
      time: unitTime,
      qty: String(entry.quantity || 1),
      unit: formatCurrency(unitPrice),
      subtotal: formatCurrency(subtotalPrice),
    });

    if (hasExtras) {
      entry.additionalItems.forEach((ex) => {
        const exQty = (Number(ex.quantity) || 0) * (Number(entry.quantity) || 1);
        const exSubtotal = (Number(ex.total) || 0) * (Number(entry.quantity) || 1);
        rows.push({
          isExtra: true,
          label: truncateText(`- ${ex.description || 'Item adicional'}`, 28),
          weight: '-',
          time: '-',
          qty: String(exQty),
          unit: formatCurrency(ex.unitPrice),
          subtotal: formatCurrency(exSubtotal),
        });
      });
    }
  });

  const pagesCmds = [];
  let cmds = [];
  let y = PAGE_H - MARGIN;

  const startHeader = (isContinuation = false) => {
    const segW = CONTENT_W / 3;
    drawRect(cmds, { x: MARGIN, y: PAGE_H - 34, w: segW, h: 4, fill: [0.118, 0.227, 0.541] });
    drawRect(cmds, { x: MARGIN + segW, y: PAGE_H - 34, w: segW, h: 4, fill: [0.843, 0.149, 0.239] });
    drawRect(cmds, { x: MARGIN + segW * 2, y: PAGE_H - 34, w: segW, h: 4, fill: [1.0, 0.416, 0.102] });

    let titleX = MARGIN;
    let logoBottomY = PAGE_H - 42;

    if (jpegLogo) {
      const maxW = 72;
      const maxH = 38;
      const scale = Math.min(maxW / jpegLogo.width, maxH / jpegLogo.height);
      const drawW = jpegLogo.width * scale;
      const drawH = jpegLogo.height * scale;
      const imgY = PAGE_H - 42 - drawH;
      cmds.push(
        `q ${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${MARGIN.toFixed(2)} ${imgY.toFixed(2)} cm /Im1 Do Q`
      );
      titleX = MARGIN + drawW + 12;
      logoBottomY = imgY;
    }

    y = PAGE_H - 60;
    if (customBranding) {
      drawText(cmds, {
        x: titleX,
        y,
        text: truncateText(brandName, 34),
        font: 'F2',
        size: 18,
        color: [0.059, 0.09, 0.165],
      });
    } else {
      drawText(cmds, {
        x: titleX,
        y,
        text: 'Fênix',
        font: 'F2',
        size: 20,
        color: [0.059, 0.09, 0.165],
      });
      drawText(cmds, {
        x: titleX + 58,
        y,
        text: 'Calc - 3D',
        font: 'F2',
        size: 20,
        color: [1.0, 0.416, 0.102],
      });
    }

    drawRightAlignedText(cmds, {
      rightX: RIGHT_X,
      y: y + 4,
      text: `Data: ${date}`,
      font: 'F1',
      size: 10,
      color: [0.278, 0.333, 0.412],
    });

    y -= 18;
    drawText(cmds, {
      x: titleX,
      y,
      text: isContinuation
        ? 'Orçamento / Lista de Venda (continuação)'
        : 'Orçamento / Lista de Venda',
      font: 'F1',
      size: 11,
      color: [0.278, 0.333, 0.412],
    });

    if (cleanClient) {
      drawRightAlignedText(cmds, {
        rightX: RIGHT_X,
        y,
        text: `Cliente: ${truncateText(cleanClient, 38)}`,
        font: 'F2',
        size: 10,
        color: [0.059, 0.09, 0.165],
      });
    }

    if (sellerMetaLine) {
      y -= 15;
      drawText(cmds, {
        x: titleX,
        y,
        text: truncateText(sellerMetaLine, 68),
        font: 'F1',
        size: 9.5,
        color: [0.392, 0.455, 0.545],
      });
    }

    y = Math.min(y, logoBottomY) - 14;
    drawLine(cmds, { x1: MARGIN, y1: y, x2: RIGHT_X, y2: y, color: [0.85, 0.88, 0.92], width: 1 });
    y -= 24;

    drawRect(cmds, { x: MARGIN, y: y - 7, w: CONTENT_W, h: 24, fill: [0.945, 0.961, 0.976] });
    drawText(cmds, {
      x: MARGIN + 8,
      y: y + 1,
      text: 'Item / Descrição',
      font: 'F2',
      size: 9,
      color: [0.2, 0.255, 0.333],
    });
    drawRightAlignedText(cmds, {
      rightX: MARGIN + 260,
      y: y + 1,
      text: 'Filamento',
      font: 'F2',
      size: 9,
      color: [0.2, 0.255, 0.333],
    });
    drawRightAlignedText(cmds, {
      rightX: MARGIN + 322,
      y: y + 1,
      text: 'Tempo',
      font: 'F2',
      size: 9,
      color: [0.2, 0.255, 0.333],
    });
    drawRightAlignedText(cmds, {
      rightX: MARGIN + 362,
      y: y + 1,
      text: 'Qtd.',
      font: 'F2',
      size: 9,
      color: [0.2, 0.255, 0.333],
    });
    drawRightAlignedText(cmds, {
      rightX: MARGIN + 436,
      y: y + 1,
      text: 'Valor Unit.',
      font: 'F2',
      size: 9,
      color: [0.2, 0.255, 0.333],
    });
    drawRightAlignedText(cmds, {
      rightX: RIGHT_X - 8,
      y: y + 1,
      text: 'Valor Total',
      font: 'F2',
      size: 9,
      color: [0.2, 0.255, 0.333],
    });
    y -= 24;
  };

  startHeader(false);

  rows.forEach((row) => {
    if (y < 120) {
      pagesCmds.push(cmds.join('\n'));
      cmds = [];
      startHeader(true);
    }

    if (row.isExtra) {
      drawRect(cmds, { x: MARGIN, y: y - 7, w: CONTENT_W, h: 22, fill: [0.976, 0.984, 0.992] });
      drawText(cmds, {
        x: MARGIN + 16,
        y: y + 1,
        text: row.label,
        font: 'F1',
        size: 9,
        color: [0.278, 0.333, 0.412],
      });
      drawRightAlignedText(cmds, {
        rightX: MARGIN + 260,
        y: y + 1,
        text: row.weight,
        font: 'F1',
        size: 9,
        color: [0.278, 0.333, 0.412],
      });
      drawRightAlignedText(cmds, {
        rightX: MARGIN + 322,
        y: y + 1,
        text: row.time,
        font: 'F1',
        size: 9,
        color: [0.278, 0.333, 0.412],
      });
      drawRightAlignedText(cmds, {
        rightX: MARGIN + 362,
        y: y + 1,
        text: row.qty,
        font: 'F1',
        size: 9,
        color: [0.278, 0.333, 0.412],
      });
      drawRightAlignedText(cmds, {
        rightX: MARGIN + 436,
        y: y + 1,
        text: row.unit,
        font: 'F1',
        size: 9,
        color: [0.278, 0.333, 0.412],
      });
      drawRightAlignedText(cmds, {
        rightX: RIGHT_X - 8,
        y: y + 1,
        text: row.subtotal,
        font: 'F1',
        size: 9,
        color: [0.278, 0.333, 0.412],
      });
    } else {
      drawText(cmds, {
        x: MARGIN + 8,
        y: y + 1,
        text: row.label,
        font: 'F2',
        size: 9.5,
        color: [0.059, 0.09, 0.165],
      });
      drawRightAlignedText(cmds, {
        rightX: MARGIN + 260,
        y: y + 1,
        text: row.weight,
        font: 'F1',
        size: 9.5,
        color: [0.059, 0.09, 0.165],
      });
      drawRightAlignedText(cmds, {
        rightX: MARGIN + 322,
        y: y + 1,
        text: row.time,
        font: 'F1',
        size: 9.5,
        color: [0.059, 0.09, 0.165],
      });
      drawRightAlignedText(cmds, {
        rightX: MARGIN + 362,
        y: y + 1,
        text: row.qty,
        font: 'F1',
        size: 9.5,
        color: [0.059, 0.09, 0.165],
      });
      drawRightAlignedText(cmds, {
        rightX: MARGIN + 436,
        y: y + 1,
        text: row.unit,
        font: 'F1',
        size: 9.5,
        color: [0.059, 0.09, 0.165],
      });
      drawRightAlignedText(cmds, {
        rightX: RIGHT_X - 8,
        y: y + 1,
        text: row.subtotal,
        font: 'F2',
        size: 9.5,
        color: [0.059, 0.09, 0.165],
      });
    }

    drawLine(cmds, { x1: MARGIN, y1: y - 7, x2: RIGHT_X, y2: y - 7, color: [0.91, 0.93, 0.95] });
    y -= 23;
  });

  const footerNeededHeight = 104 + (notesLines.length > 0 ? 18 + notesLines.length * 13 : 0);
  if (y < footerNeededHeight + 30) {
    pagesCmds.push(cmds.join('\n'));
    cmds = [];
    startHeader(true);
  }

  // Linha de Totais logo abaixo dos itens
  drawRect(cmds, { x: MARGIN, y: y - 7, w: CONTENT_W, h: 24, fill: [0.933, 0.949, 0.965] });
  drawText(cmds, {
    x: MARGIN + 8,
    y: y + 1,
    text: 'Totais',
    font: 'F2',
    size: 9.5,
    color: [0.059, 0.09, 0.165],
  });
  drawRightAlignedText(cmds, {
    rightX: MARGIN + 260,
    y: y + 1,
    text: formatClientWeight(summary.totalWeightGrams, clientFilamentMultiplier),
    font: 'F2',
    size: 9.5,
    color: [0.059, 0.09, 0.165],
  });
  drawRightAlignedText(cmds, {
    rightX: MARGIN + 322,
    y: y + 1,
    text: formatClientDuration(summary.totalPrintMinutes),
    font: 'F2',
    size: 9.5,
    color: [0.059, 0.09, 0.165],
  });
  drawRightAlignedText(cmds, {
    rightX: MARGIN + 362,
    y: y + 1,
    text: String(summary.totalUnits),
    font: 'F2',
    size: 9.5,
    color: [0.059, 0.09, 0.165],
  });
  drawRightAlignedText(cmds, {
    rightX: MARGIN + 436,
    y: y + 1,
    text: '-',
    font: 'F2',
    size: 9.5,
    color: [0.278, 0.333, 0.412],
  });
  drawRightAlignedText(cmds, {
    rightX: RIGHT_X - 8,
    y: y + 1,
    text: formatCurrency(summary.totalSalePrice),
    font: 'F2',
    size: 9.5,
    color: [0.059, 0.09, 0.165],
  });
  drawLine(cmds, { x1: MARGIN, y1: y - 7, x2: RIGHT_X, y2: y - 7, color: [0.796, 0.835, 0.882], width: 1.2 });
  y -= 26;

  y -= 14;
  drawRect(cmds, { x: MARGIN, y: y - 12, w: CONTENT_W, h: 40, fill: [0.02, 0.588, 0.412] });
  drawText(cmds, {
    x: MARGIN + 16,
    y: y + 3,
    text: 'Total a Pagar',
    font: 'F2',
    size: 13,
    color: [1, 1, 1],
  });
  drawRightAlignedText(cmds, {
    rightX: RIGHT_X - 16,
    y: y + 1,
    text: formatCurrency(summary.totalSalePrice),
    font: 'F2',
    size: 17,
    color: [1, 1, 1],
  });

  if (notesLines.length > 0) {
    y -= 30;
    drawText(cmds, {
      x: MARGIN,
      y,
      text: 'Observações:',
      font: 'F2',
      size: 9.5,
      color: [0.2, 0.255, 0.333],
    });
    y -= 14;
    notesLines.forEach((line) => {
      drawText(cmds, {
        x: MARGIN,
        y,
        text: line,
        font: 'F1',
        size: 9.5,
        color: [0.278, 0.333, 0.412],
      });
      y -= 13;
    });
  }

  const footerText = customBranding
    ? `Orçamento gerado por ${truncateText(brandName, 50)}`
    : 'Documento gerado pela Fênix Calc - 3D';

  drawText(cmds, {
    x: MARGIN,
    y: 34,
    text: footerText,
    font: 'F1',
    size: 8.5,
    color: [0.47, 0.53, 0.6],
  });

  pagesCmds.push(cmds.join('\n'));

  // Montagem binária exata dos objetos PDF 1.4 (com suporte opcional a XObject JPEG)
  const objectChunks = [];
  const pageCount = pagesCmds.length;
  const imageObjId = jpegLogo ? 5 : null;
  const firstPageObjId = jpegLogo ? 6 : 5;
  const pageIds = [];

  for (let i = 0; i < pageCount; i += 1) {
    pageIds.push(firstPageObjId + i * 2);
  }

  objectChunks[1] = asciiToBytes('<< /Type /Catalog /Pages 2 0 R >>');
  objectChunks[2] = asciiToBytes(
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>`
  );
  objectChunks[3] = asciiToBytes(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
  );
  objectChunks[4] = asciiToBytes(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
  );

  if (jpegLogo && imageObjId) {
    const imgHeader = asciiToBytes(
      `<< /Type /XObject /Subtype /Image /Width ${jpegLogo.width} /Height ${jpegLogo.height} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegLogo.bytes.length} >>\nstream\n`
    );
    const imgFooter = asciiToBytes('\nendstream');
    objectChunks[imageObjId] = concatBytes([imgHeader, jpegLogo.bytes, imgFooter]);
  }

  const xObjectDict = imageObjId ? ` /XObject << /Im1 ${imageObjId} 0 R >>` : '';

  pagesCmds.forEach((streamContent, idx) => {
    const pageObjId = firstPageObjId + idx * 2;
    const contentObjId = pageObjId + 1;
    objectChunks[pageObjId] = asciiToBytes(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
        `/Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xObjectDict} >> /Contents ${contentObjId} 0 R >>`
    );
    objectChunks[contentObjId] = asciiToBytes(
      `<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream`
    );
  });

  const parts = [asciiToBytes('%PDF-1.4\n')];
  let byteOffset = parts[0].length;
  const offsets = [0];

  for (let id = 1; id < objectChunks.length; id += 1) {
    offsets[id] = byteOffset;
    const head = asciiToBytes(`${id} 0 obj\n`);
    const body = objectChunks[id];
    const tail = asciiToBytes('\nendobj\n');
    parts.push(head, body, tail);
    byteOffset += head.length + body.length + tail.length;
  }

  const xrefOffset = byteOffset;
  let xrefStr = `xref\n0 ${objectChunks.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objectChunks.length; id += 1) {
    xrefStr += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  }
  xrefStr += `trailer\n<< /Size ${objectChunks.length} /Root 1 0 R >>\n`;
  xrefStr += `startxref\n${xrefOffset}\n%%EOF`;

  parts.push(asciiToBytes(xrefStr));
  return concatBytes(parts);
};

/**
 * Gera string ASCII de documento PDF 1.4 válido (útil para inspeção/testes textuais).
 */
export const generateClientReportPdfString = (params) => {
  const bytes = generateClientReportPdfBytes(params);
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
};

/**
 * Gera um Blob application/pdf pronto para download ou compartilhamento via Web Share API.
 */
export const generateClientReportPdfBlob = (params) => {
  const pdfBytes = generateClientReportPdfBytes(params);
  return new Blob([pdfBytes], { type: 'application/pdf' });
};

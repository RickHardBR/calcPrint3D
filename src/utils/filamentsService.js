import { supabase } from '../lib/supabaseClient';
import { escapeHtml, formatCurrency } from './salesReport';

export const DEFAULT_FILAMENT_FORM = {
  name: '',
  brand: '',
  material_type: 'PLA',
  code: '',
  temp_nozzle_min: '190',
  temp_nozzle_max: '215',
  temp_bed: '60',
  spool_weight_kg: '1',
  stock_grams: '1000',
  length_meters: '330',
  remaining_meters: '330',
  price_per_kg: '110',
  supplier: '',
};

const toNumber = (value, fallback = 0) => {
  const n = Number(String(value ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : fallback;
};

const toNullableInt = (value) => {
  if (value === '' || value === null || value === undefined) return null;
  const n = Math.round(toNumber(value, NaN));
  return Number.isFinite(n) ? n : null;
};

/**
 * Calcula metros proporcionais ao peso em gramas com base no carretel.
 */
export const calculateEstimatedMeters = (
  grams,
  spoolWeightGrams = 1000,
  lengthMeters = 330
) => {
  const g = Math.max(0, toNumber(grams, 0));
  const spoolG = Math.max(1, toNumber(spoolWeightGrams, 1000));
  const totalM = Math.max(0, toNumber(lengthMeters, 330));
  return Number(((g / spoolG) * totalM).toFixed(2));
};

/**
 * Verifica se o filamento selecionado possui estoque suficiente para a impressão.
 */
export const checkFilamentStockAvailability = (filament, requiredGrams) => {
  if (!filament) {
    return {
      hasEnough: true,
      availableGrams: 0,
      requiredGrams: Math.max(0, toNumber(requiredGrams, 0)),
      missingGrams: 0,
      availableMeters: 0,
      estimatedMeters: 0,
      status: 'ok',
    };
  }

  const reqG = Math.max(0, toNumber(requiredGrams, 0));
  const availG = Math.max(0, toNumber(filament.stock_grams, 0));
  const availM = Math.max(0, toNumber(filament.remaining_meters, 0));
  const estM = calculateEstimatedMeters(
    reqG,
    filament.spool_weight_grams,
    filament.length_meters
  );
  const hasEnough = availG >= reqG;
  const missingGrams = hasEnough ? 0 : Number((reqG - availG).toFixed(1));
  const ratio =
    toNumber(filament.spool_weight_grams, 1000) > 0
      ? availG / toNumber(filament.spool_weight_grams, 1000)
      : 0;

  let status = 'ok';
  if (!hasEnough || availG <= 0) status = 'insufficient';
  else if (ratio <= 0.2) status = 'low';

  return {
    hasEnough,
    availableGrams: availG,
    requiredGrams: reqG,
    missingGrams,
    availableMeters: availM,
    estimatedMeters: estM,
    status,
  };
};

export const normalizeFilamentPayload = (form) => {
  const spoolWeightKg = Math.max(0.05, toNumber(form.spool_weight_kg, 1));
  const spoolWeightGrams = Number((spoolWeightKg * 1000).toFixed(2));
  const stockGrams =
    form.stock_grams === '' || form.stock_grams === undefined
      ? spoolWeightGrams
      : Math.max(0, toNumber(form.stock_grams, spoolWeightGrams));
  const lengthMeters = Math.max(1, toNumber(form.length_meters, 330));
  const remainingMeters =
    form.remaining_meters === '' || form.remaining_meters === undefined
      ? calculateEstimatedMeters(stockGrams, spoolWeightGrams, lengthMeters)
      : Math.max(0, toNumber(form.remaining_meters, lengthMeters));

  return {
    name: (form.name || '').trim(),
    brand: (form.brand || '').trim(),
    material_type: (form.material_type || 'PLA').trim(),
    code: (form.code || '').trim(),
    temp_nozzle_min: toNullableInt(form.temp_nozzle_min),
    temp_nozzle_max: toNullableInt(form.temp_nozzle_max),
    temp_bed: toNullableInt(form.temp_bed),
    spool_weight_grams: spoolWeightGrams,
    stock_grams: stockGrams,
    length_meters: lengthMeters,
    remaining_meters: remainingMeters,
    price_per_kg: Math.max(0, toNumber(form.price_per_kg, 0)),
    supplier: (form.supplier || '').trim(),
    is_active: true,
  };
};

export const fetchUserFilaments = async (userId) => {
  if (!supabase || !userId) return { data: [], error: null };
  const { data, error } = await supabase
    .from('fenixcalc_filaments')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  return { data: data || [], error };
};

export const createUserFilament = async (userId, form) => {
  if (!supabase || !userId) {
    return { data: null, error: new Error('Usuário não autenticado.') };
  }
  const payload = { ...normalizeFilamentPayload(form), user_id: userId };
  const { data, error } = await supabase
    .from('fenixcalc_filaments')
    .insert(payload)
    .select('*')
    .single();
  return { data, error };
};

export const updateUserFilament = async (filamentId, form) => {
  if (!supabase || !filamentId) {
    return { data: null, error: new Error('Filamento inválido.') };
  }
  const payload = normalizeFilamentPayload(form);
  const { data, error } = await supabase
    .from('fenixcalc_filaments')
    .update(payload)
    .eq('id', filamentId)
    .select('*')
    .single();
  return { data, error };
};

export const deleteUserFilament = async (filamentId) => {
  if (!supabase || !filamentId) {
    return { error: new Error('Filamento inválido.') };
  }
  const { error } = await supabase
    .from('fenixcalc_filaments')
    .delete()
    .eq('id', filamentId);
  return { error };
};

/**
 * Subtrai gramas (e metros proporcionais) do estoque do filamento após uma impressão.
 */
export const deductFilamentStock = async (filament, usedGrams) => {
  if (!supabase || !filament?.id) {
    return { data: null, error: new Error('Filamento inválido.') };
  }
  const used = Math.max(0, toNumber(usedGrams, 0));
  const currentGrams = Math.max(0, toNumber(filament.stock_grams, 0));
  const nextGrams = Number(Math.max(0, currentGrams - used).toFixed(2));
  const usedMeters = calculateEstimatedMeters(
    used,
    filament.spool_weight_grams,
    filament.length_meters
  );
  const currentMeters = Math.max(0, toNumber(filament.remaining_meters, 0));
  const nextMeters = Number(Math.max(0, currentMeters - usedMeters).toFixed(2));

  const { data, error } = await supabase
    .from('fenixcalc_filaments')
    .update({
      stock_grams: nextGrams,
      remaining_meters: nextMeters,
    })
    .eq('id', filament.id)
    .select('*')
    .single();

  return { data, error, usedGrams: used, usedMeters };
};

/**
 * Adiciona gramas (e metros proporcionais) ao estoque de um filamento (ex.: reposição de rolo).
 */
export const restockFilament = async (filament, addedGrams = 1000) => {
  if (!supabase || !filament?.id) {
    return { data: null, error: new Error('Filamento inválido.') };
  }
  const addG = Math.max(0, toNumber(addedGrams, 1000));
  const nextGrams = Number((toNumber(filament.stock_grams, 0) + addG).toFixed(2));
  const addM = calculateEstimatedMeters(
    addG,
    filament.spool_weight_grams,
    filament.length_meters
  );
  const nextMeters = Number(
    (toNumber(filament.remaining_meters, 0) + addM).toFixed(2)
  );

  const { data, error } = await supabase
    .from('fenixcalc_filaments')
    .update({
      stock_grams: nextGrams,
      remaining_meters: nextMeters,
    })
    .eq('id', filament.id)
    .select('*')
    .single();

  return { data, error };
};

const sanitizeCsvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

/**
 * Gera CSV do relatório de filamentos em estoque.
 */
export const generateFilamentStockCsv = ({ filaments = [] }) => {
  const headers = [
    'Código',
    'Nome / Cor',
    'Marca',
    'Tipo',
    'Temp. Bico Mín. (°C)',
    'Temp. Bico Máx. (°C)',
    'Temp. Mesa (°C)',
    'Carretel (kg)',
    'Estoque (g)',
    'Metros Restantes (m)',
    'Preço/kg (R$)',
    'Valor em Estoque (R$)',
    'Fornecedor',
  ];

  const rows = filaments.map((f) => {
    const stockG = toNumber(f.stock_grams, 0);
    const priceKg = toNumber(f.price_per_kg, 0);
    const stockValue = (stockG / 1000) * priceKg;
    return [
      f.code || '',
      f.name || '',
      f.brand || '',
      f.material_type || '',
      f.temp_nozzle_min ?? '',
      f.temp_nozzle_max ?? '',
      f.temp_bed ?? '',
      (toNumber(f.spool_weight_grams, 1000) / 1000).toFixed(2).replace('.', ','),
      stockG.toFixed(1).replace('.', ','),
      toNumber(f.remaining_meters, 0).toFixed(1).replace('.', ','),
      priceKg.toFixed(2).replace('.', ','),
      stockValue.toFixed(2).replace('.', ','),
      f.supplier || '',
    ]
      .map(sanitizeCsvCell)
      .join(';');
  });

  return `\uFEFF${[headers.map(sanitizeCsvCell).join(';'), ...rows].join('\r\n')}`;
};

/**
 * Gera HTML pronto para impressão/PDF do relatório de filamentos em estoque.
 */
export const generateFilamentStockReportHtml = ({ filaments = [], dateStr = '' }) => {
  const date = escapeHtml(dateStr || new Date().toLocaleDateString('pt-BR'));
  const totalGrams = filaments.reduce((acc, f) => acc + toNumber(f.stock_grams, 0), 0);
  const totalMeters = filaments.reduce((acc, f) => acc + toNumber(f.remaining_meters, 0), 0);
  const totalValue = filaments.reduce(
    (acc, f) => acc + (toNumber(f.stock_grams, 0) / 1000) * toNumber(f.price_per_kg, 0),
    0
  );
  const lowCount = filaments.filter(
    (f) => toNumber(f.stock_grams, 0) <= toNumber(f.spool_weight_grams, 1000) * 0.2
  ).length;

  const rowsHtml = filaments
    .map((f) => {
      const stockG = toNumber(f.stock_grams, 0);
      const spoolG = Math.max(1, toNumber(f.spool_weight_grams, 1000));
      const pct = Math.min(100, Math.round((stockG / spoolG) * 100));
      const statusText = stockG <= 0 ? 'Esgotado' : pct <= 20 ? 'Baixo' : 'Normal';
      const statusClass = stockG <= 0 ? 'danger' : pct <= 20 ? 'warn' : 'ok';
      const nozzleText =
        f.temp_nozzle_min || f.temp_nozzle_max
          ? `${f.temp_nozzle_min ?? '?'}–${f.temp_nozzle_max ?? '?'}°C`
          : '—';
      const bedText = f.temp_bed ? `${f.temp_bed}°C` : '—';
      const stockValue = (stockG / 1000) * toNumber(f.price_per_kg, 0);

      return `
        <tr>
          <td>${escapeHtml(f.code || '—')}</td>
          <td><strong>${escapeHtml(f.name)}</strong><div class="sub">${escapeHtml(f.brand)} · ${escapeHtml(f.material_type)}</div></td>
          <td>Bico: ${escapeHtml(nozzleText)}<div class="sub">Mesa: ${escapeHtml(bedText)}</div></td>
          <td class="num">${escapeHtml((stockG / 1000).toFixed(2))} kg<div class="sub">${escapeHtml(stockG.toFixed(0))} g (${pct}%)</div></td>
          <td class="num">${escapeHtml(toNumber(f.remaining_meters, 0).toFixed(1))} m</td>
          <td class="num">${escapeHtml(formatCurrency(f.price_per_kg))}<div class="sub">Est.: ${escapeHtml(formatCurrency(stockValue))}</div></td>
          <td><span class="badge ${statusClass}">${statusText}</span></td>
        </tr>
      `;
    })
    .join('');

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Fênix Calc - 3D · Relatório de Estoque de Filamentos</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Inter', system-ui, sans-serif; color: #0f172a; background: #fff; padding: 28px; line-height: 1.4; }
    .top-bar { height: 4px; background: linear-gradient(100deg, #1E3A8A 0%, #D7263D 55%, #FF6A1A 100%); border-radius: 99px; margin-bottom: 18px; }
    .head { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 14px; margin-bottom: 18px; }
    .title { font-size: 20px; font-weight: 800; }
    .title em { font-style: normal; color: #ff6b35; }
    .sub-title { font-size: 13px; color: #475569; margin-top: 2px; }
    .cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 18px; }
    .stat { border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; background: #f8fafc; }
    .stat-label { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .stat-val { font-size: 16px; font-weight: 800; margin-top: 3px; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    th { text-align: left; background: #f1f5f9; padding: 9px 10px; border-bottom: 2px solid #cbd5e1; }
    td { padding: 9px 10px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    th.num, td.num { text-align: right; white-space: nowrap; }
    .sub { font-size: 11px; color: #64748b; margin-top: 2px; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 99px; font-size: 11px; font-weight: 700; }
    .badge.ok { background: #dcfce7; color: #166534; }
    .badge.warn { background: #fef3c7; color: #92400e; }
    .badge.danger { background: #fee2e2; color: #991b1b; }
    @media print { body { padding: 12px; } }
  </style>
</head>
<body>
  <div class="top-bar"></div>
  <div class="head">
    <div>
      <div class="title">Fênix <em>Calc - 3D</em></div>
      <div class="sub-title">Relatório de Filamentos em Estoque</div>
    </div>
    <div><strong>Data:</strong> ${date}</div>
  </div>
  <div class="cards">
    <div class="stat"><div class="stat-label">Filamentos</div><div class="stat-val">${filaments.length}</div></div>
    <div class="stat"><div class="stat-label">Peso Total</div><div class="stat-val">${(totalGrams / 1000).toFixed(2)} kg</div></div>
    <div class="stat"><div class="stat-label">Metros Totais</div><div class="stat-val">${totalMeters.toFixed(0)} m</div></div>
    <div class="stat"><div class="stat-label">Valor em Estoque</div><div class="stat-val">${escapeHtml(formatCurrency(totalValue))}</div></div>
  </div>
  ${lowCount > 0 ? `<p style="margin-bottom:12px;font-size:12.5px;color:#b45309;"><strong>Atenção:</strong> ${lowCount} filamento(s) com estoque baixo ou esgotado.</p>` : ''}
  <table>
    <thead>
      <tr>
        <th>Código</th>
        <th>Filamento / Marca</th>
        <th>Temperaturas</th>
        <th class="num">Estoque</th>
        <th class="num">Metros</th>
        <th class="num">Preço/kg</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml || '<tr><td colspan="7" style="text-align:center;color:#64748b;">Nenhum filamento cadastrado.</td></tr>'}
    </tbody>
  </table>
</body>
</html>`;
};

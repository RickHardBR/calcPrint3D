import { supabase } from '../lib/supabaseClient.js';
import { summarizeSalesEntries } from './salesReport.js';

const ORDERS_STORAGE_KEY = 'fenix-calc-saved-orders';

export const formatOrderNumber = (seq) => {
  const num = Math.max(1, Math.floor(Number(seq) || 1));
  return `PED-${String(num).padStart(4, '0')}`;
};

export const extractOrderSequence = (orderNumber) => {
  const match = String(orderNumber || '').match(/(\d+)\s*$/);
  return match ? parseInt(match[1], 10) : 0;
};

export const computeNextOrderNumber = (existingOrders = []) => {
  const maxSeq = existingOrders.reduce((max, order) => {
    const seq = extractOrderSequence(order?.orderNumber || order?.order_number);
    return Math.max(max, seq);
  }, 0);
  return formatOrderNumber(maxSeq + 1);
};

export const loadLocalOrders = () => {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveLocalOrders = (orders) => {
  try {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // Ignora falha de armazenamento em ambientes restritos
  }
};

const mapDbQuoteToOrder = (quote, items = [], additionalItems = []) => {
  const extrasByItemId = new Map();
  additionalItems.forEach((extra) => {
    const list = extrasByItemId.get(extra.quote_item_id) || [];
    list.push({
      description: extra.description || '',
      quantity: Number(extra.quantity) || 0,
      unitPrice: Number(extra.unit_price) || 0,
      total: Number(extra.total_price) || 0,
    });
    extrasByItemId.set(extra.quote_item_id, list);
  });

  const mappedEntries = items
    .filter((item) => item.quote_id === quote.id)
    .map((item) => {
      const qty = Math.max(1, Number(item.quantity) || 1);
      const itemExtras = extrasByItemId.get(item.id) || [];
      const unitExtras = itemExtras.reduce((acc, ex) => acc + (Number(ex.total) || 0), 0);
      const unitFilament = Number(item.unit_filament_cost) || 0;
      const unitEnergy = Number(item.unit_energy_cost) || 0;
      const unitMachine = Number(item.unit_machine_cost) || 0;
      const unitProduction = Number(item.unit_production_cost) || 0;
      const unitProfit = Number(item.unit_profit) || 0;
      const unitSale = Number(item.unit_sale_price) || 0;
      const totalSale = Number(item.total_sale_price) || unitSale * qty;

      return {
        id: item.id,
        name: item.name || 'Peça 3D',
        clientName: quote.client_name || '',
        quantity: qty,
        printerId: item.printer_id || 'custom',
        printerName: item.printer_name || 'Impressora',
        powerW: Number(item.power_watts) || 0,
        filamentBrandId: '',
        filamentBrandName: item.filament_brand || '',
        filamentTypeId: '',
        filamentTypeName: item.filament_type || '',
        filamentPriceKg: Number(item.filament_price_per_kg) || 0,
        printWeightGrams: Number(item.print_weight_grams) || 0,
        printTimeHours: Number(item.print_time_hours) || 0,
        printTimeMinutes: Number(item.print_time_minutes) || 0,
        selectedUF: item.uf || '',
        selectedDistribuidora: item.distributor || '',
        energyTariff: Number(item.kwh_price) || 0,
        machineDepreciationRate: 0,
        failureRate: 0,
        profitMargin: Number(item.profit_margin_percent) || 0,
        additionalItems: itemExtras,
        unitCosts: {
          filamentCost: unitFilament,
          energyCost: unitEnergy,
          machineCost: unitMachine,
          totalProductionCost: unitProduction,
          profitValue: unitProfit,
          baseSuggestedPrice: Math.max(0, unitSale - unitExtras),
          additionalItemsTotal: unitExtras,
          suggestedPrice: unitSale,
        },
        totals: {
          filamentCost: unitFilament * qty,
          energyCost: unitEnergy * qty,
          machineCost: unitMachine * qty,
          totalProductionCost: unitProduction * qty,
          profitValue: unitProfit * qty,
          additionalItemsTotal: unitExtras * qty,
          salePrice: totalSale,
        },
      };
    });

  const dateObj = quote.quote_date ? new Date(`${quote.quote_date}T12:00:00`) : new Date();
  const dateStr = Number.isNaN(dateObj.getTime())
    ? new Date().toLocaleDateString('pt-BR')
    : dateObj.toLocaleDateString('pt-BR');

  return {
    id: quote.id,
    orderNumber: quote.order_number || formatOrderNumber(1),
    clientName: quote.client_name || '',
    status: quote.status || 'rascunho',
    quoteDate: quote.quote_date || '',
    dateStr,
    notes: quote.notes || '',
    entries: mappedEntries,
    summary: {
      totalUnits: mappedEntries.reduce((acc, e) => acc + (Number(e.quantity) || 1), 0),
      totalWeightGrams: Number(quote.total_weight_grams) || 0,
      totalPrintMinutes: Number(quote.total_print_minutes) || 0,
      totalProductionCost: Number(quote.total_production_cost) || 0,
      totalAdditionalItems: Number(quote.total_additional_items) || 0,
      totalProfit: Number(quote.total_profit) || 0,
      totalSalePrice: Number(quote.total_sale_price) || 0,
    },
    createdAt: quote.created_at || new Date().toISOString(),
  };
};

export const fetchSavedOrders = async (userId) => {
  if (!supabase || !userId) {
    return { data: loadLocalOrders(), error: null };
  }

  const { data: quotes, error: quotesError } = await supabase
    .from('fenixcalc_quotes')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (quotesError || !quotes) {
    return { data: loadLocalOrders(), error: quotesError };
  }

  if (quotes.length === 0) {
    return { data: [], error: null };
  }

  const quoteIds = quotes.map((q) => q.id);
  const { data: items, error: itemsError } = await supabase
    .from('fenixcalc_quote_items')
    .select('*')
    .in('quote_id', quoteIds)
    .order('created_at', { ascending: true });

  if (itemsError) {
    return { data: [], error: itemsError };
  }

  const itemIds = (items || []).map((i) => i.id);
  let additionalItems = [];
  if (itemIds.length > 0) {
    const { data: extras } = await supabase
      .from('fenixcalc_quote_additional_items')
      .select('*')
      .in('quote_item_id', itemIds);
    additionalItems = extras || [];
  }

  const mapped = quotes.map((q) => mapDbQuoteToOrder(q, items || [], additionalItems));
  saveLocalOrders(mapped);
  return { data: mapped, error: null };
};

export const createSavedOrder = async ({
  userId,
  clientName = '',
  entries = [],
  notes = '',
  existingOrders = [],
}) => {
  if (!entries || entries.length === 0) {
    return { data: null, error: new Error('Adicione pelo menos uma peça antes de salvar o pedido.') };
  }

  const orderNumber = computeNextOrderNumber(existingOrders);
  const summary = summarizeSalesEntries(entries);
  const cleanClient = (clientName || entries[0]?.clientName || '').trim();
  const todayIso = new Date().toISOString().slice(0, 10);
  const dateStr = new Date().toLocaleDateString('pt-BR');

  const localFallbackOrder = {
    id: `local-${Date.now()}`,
    orderNumber,
    clientName: cleanClient,
    status: 'rascunho',
    quoteDate: todayIso,
    dateStr,
    notes: notes.trim(),
    entries,
    summary,
    createdAt: new Date().toISOString(),
  };

  if (!supabase || !userId) {
    const nextLocal = [localFallbackOrder, ...existingOrders];
    saveLocalOrders(nextLocal);
    return { data: localFallbackOrder, error: null };
  }

  const { data: quote, error: quoteError } = await supabase
    .from('fenixcalc_quotes')
    .insert({
      user_id: userId,
      order_number: orderNumber,
      client_name: cleanClient,
      status: 'rascunho',
      quote_date: todayIso,
      notes: notes.trim(),
      total_weight_grams: Number(summary.totalWeightGrams.toFixed(2)),
      total_print_minutes: Math.round(summary.totalPrintMinutes),
      total_production_cost: Number(summary.totalProductionCost.toFixed(2)),
      total_additional_items: Number(summary.totalAdditionalItems.toFixed(2)),
      total_profit: Number(summary.totalProfit.toFixed(2)),
      total_sale_price: Number(summary.totalSalePrice.toFixed(2)),
    })
    .select('*')
    .single();

  if (quoteError || !quote) {
    return { data: null, error: quoteError || new Error('Erro ao salvar o pedido.') };
  }

  const itemsPayload = entries.map((entry) => ({
    quote_id: quote.id,
    user_id: userId,
    name: entry.name || 'Peça 3D',
    quantity: Math.max(1, Number(entry.quantity) || 1),
    print_weight_grams: Number(entry.printWeightGrams) || 0,
    print_time_hours: Math.floor(Number(entry.printTimeHours) || 0),
    print_time_minutes: Math.floor(Number(entry.printTimeMinutes) || 0),
    printer_name: entry.printerName || '',
    power_watts: Number(entry.powerW) || 0,
    filament_brand: entry.filamentBrandName || '',
    filament_type: entry.filamentTypeName || '',
    filament_name: '',
    filament_price_per_kg: Number(entry.filamentPriceKg) || 0,
    uf: entry.selectedUF || '',
    distributor: entry.selectedDistribuidora || '',
    kwh_price: Number(entry.energyTariff) || 0,
    profit_margin_percent: Number(entry.profitMargin) || 0,
    unit_filament_cost: Number(entry.unitCosts?.filamentCost) || 0,
    unit_energy_cost: Number(entry.unitCosts?.energyCost) || 0,
    unit_machine_cost: Number(entry.unitCosts?.machineCost) || 0,
    unit_production_cost: Number(entry.unitCosts?.totalProductionCost) || 0,
    unit_profit: Number(entry.unitCosts?.profitValue) || 0,
    unit_sale_price: Number(entry.unitCosts?.suggestedPrice) || 0,
    total_sale_price: Number(entry.totals?.salePrice) || 0,
  }));

  const { data: insertedItems, error: itemsError } = await supabase
    .from('fenixcalc_quote_items')
    .insert(itemsPayload)
    .select('*');

  if (itemsError) {
    return { data: null, error: itemsError };
  }

  const extrasPayload = [];
  (insertedItems || []).forEach((dbItem, idx) => {
    const sourceEntry = entries[idx];
    if (Array.isArray(sourceEntry?.additionalItems)) {
      sourceEntry.additionalItems.forEach((ex) => {
        extrasPayload.push({
          quote_item_id: dbItem.id,
          user_id: userId,
          description: ex.description || '',
          quantity: Number(ex.quantity) || 1,
          unit_price: Number(ex.unitPrice) || 0,
          total_price: Number(ex.total) || 0,
        });
      });
    }
  });

  if (extrasPayload.length > 0) {
    await supabase.from('fenixcalc_quote_additional_items').insert(extrasPayload);
  }

  const savedOrder = mapDbQuoteToOrder(quote, insertedItems || [], extrasPayload);
  const nextOrders = [savedOrder, ...existingOrders];
  saveLocalOrders(nextOrders);
  return { data: savedOrder, error: null };
};

export const updateSavedOrder = async ({
  orderId,
  orderNumber = '',
  userId,
  clientName = '',
  entries = [],
  notes = '',
  existingOrders = [],
}) => {
  if (!orderId) {
    return { data: null, error: new Error('Pedido inválido.') };
  }
  if (!entries || entries.length === 0) {
    return {
      data: null,
      error: new Error('O pedido precisa ter pelo menos uma peça para ser salvo.'),
    };
  }

  const summary = summarizeSalesEntries(entries);
  const cleanClient = (clientName || entries[0]?.clientName || '').trim();
  const previousOrder = existingOrders.find((o) => o.id === orderId);
  const resolvedOrderNumber =
    orderNumber || previousOrder?.orderNumber || formatOrderNumber(1);
  const quoteDate = previousOrder?.quoteDate || new Date().toISOString().slice(0, 10);
  const dateStr = previousOrder?.dateStr || new Date().toLocaleDateString('pt-BR');

  const localUpdatedOrder = {
    id: orderId,
    orderNumber: resolvedOrderNumber,
    clientName: cleanClient,
    status: previousOrder?.status || 'rascunho',
    quoteDate,
    dateStr,
    notes: notes.trim(),
    entries,
    summary,
    createdAt: previousOrder?.createdAt || new Date().toISOString(),
  };

  if (!supabase || !userId || String(orderId).startsWith('local-')) {
    const nextLocal = existingOrders.map((o) => (o.id === orderId ? localUpdatedOrder : o));
    saveLocalOrders(nextLocal);
    return { data: localUpdatedOrder, error: null };
  }

  const { data: quote, error: quoteError } = await supabase
    .from('fenixcalc_quotes')
    .update({
      client_name: cleanClient,
      notes: notes.trim(),
      total_weight_grams: Number(summary.totalWeightGrams.toFixed(2)),
      total_print_minutes: Math.round(summary.totalPrintMinutes),
      total_production_cost: Number(summary.totalProductionCost.toFixed(2)),
      total_additional_items: Number(summary.totalAdditionalItems.toFixed(2)),
      total_profit: Number(summary.totalProfit.toFixed(2)),
      total_sale_price: Number(summary.totalSalePrice.toFixed(2)),
    })
    .eq('id', orderId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (quoteError || !quote) {
    return { data: null, error: quoteError || new Error('Erro ao atualizar o pedido.') };
  }

  const { error: deleteItemsError } = await supabase
    .from('fenixcalc_quote_items')
    .delete()
    .eq('quote_id', orderId)
    .eq('user_id', userId);

  if (deleteItemsError) {
    return { data: null, error: deleteItemsError };
  }

  const itemsPayload = entries.map((entry) => ({
    quote_id: quote.id,
    user_id: userId,
    name: entry.name || 'Peça 3D',
    quantity: Math.max(1, Number(entry.quantity) || 1),
    print_weight_grams: Number(entry.printWeightGrams) || 0,
    print_time_hours: Math.floor(Number(entry.printTimeHours) || 0),
    print_time_minutes: Math.floor(Number(entry.printTimeMinutes) || 0),
    printer_name: entry.printerName || '',
    power_watts: Number(entry.powerW) || 0,
    filament_brand: entry.filamentBrandName || '',
    filament_type: entry.filamentTypeName || '',
    filament_name: '',
    filament_price_per_kg: Number(entry.filamentPriceKg) || 0,
    uf: entry.selectedUF || '',
    distributor: entry.selectedDistribuidora || '',
    kwh_price: Number(entry.energyTariff) || 0,
    profit_margin_percent: Number(entry.profitMargin) || 0,
    unit_filament_cost: Number(entry.unitCosts?.filamentCost) || 0,
    unit_energy_cost: Number(entry.unitCosts?.energyCost) || 0,
    unit_machine_cost: Number(entry.unitCosts?.machineCost) || 0,
    unit_production_cost: Number(entry.unitCosts?.totalProductionCost) || 0,
    unit_profit: Number(entry.unitCosts?.profitValue) || 0,
    unit_sale_price: Number(entry.unitCosts?.suggestedPrice) || 0,
    total_sale_price: Number(entry.totals?.salePrice) || 0,
  }));

  const { data: insertedItems, error: itemsError } = await supabase
    .from('fenixcalc_quote_items')
    .insert(itemsPayload)
    .select('*');

  if (itemsError) {
    return { data: null, error: itemsError };
  }

  const extrasPayload = [];
  (insertedItems || []).forEach((dbItem, idx) => {
    const sourceEntry = entries[idx];
    if (Array.isArray(sourceEntry?.additionalItems)) {
      sourceEntry.additionalItems.forEach((ex) => {
        extrasPayload.push({
          quote_item_id: dbItem.id,
          user_id: userId,
          description: ex.description || '',
          quantity: Number(ex.quantity) || 1,
          unit_price: Number(ex.unitPrice) || 0,
          total_price: Number(ex.total) || 0,
        });
      });
    }
  });

  if (extrasPayload.length > 0) {
    await supabase.from('fenixcalc_quote_additional_items').insert(extrasPayload);
  }

  const updatedOrder = mapDbQuoteToOrder(quote, insertedItems || [], extrasPayload);
  const nextOrders = existingOrders.map((o) => (o.id === orderId ? updatedOrder : o));
  saveLocalOrders(nextOrders);
  return { data: updatedOrder, error: null };
};

export const deleteSavedOrder = async (orderId, userId) => {
  const local = loadLocalOrders().filter((o) => o.id !== orderId);
  saveLocalOrders(local);

  if (!supabase || !userId || String(orderId).startsWith('local-')) {
    return { error: null };
  }

  const { error } = await supabase
    .from('fenixcalc_quotes')
    .delete()
    .eq('id', orderId)
    .eq('user_id', userId);

  return { error };
};

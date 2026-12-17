/**
 * Calcula o subtotal de uma linha de item adicional (quantidade * preço unitário).
 */
export const calculateAdditionalItemTotal = (item) => {
  const qty = Math.max(0, parseFloat(item?.quantity) || 0);
  const unit = Math.max(0, parseFloat(item?.unitPrice) || 0);
  return qty * unit;
};

/**
 * Soma o valor total de todas as linhas de itens adicionais.
 */
export const calculateAdditionalItemsTotal = (items = []) =>
  items.reduce((sum, item) => sum + calculateAdditionalItemTotal(item), 0);

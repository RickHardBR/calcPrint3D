import React from 'react';
import styled from 'styled-components';
import { PackagePlus, Plus, Trash2 } from 'lucide-react';
import {
  calculateAdditionalItemTotal,
  calculateAdditionalItemsTotal,
} from '../utils/additionalItems';

const formatCurrency = (val) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

const SectionWrapper = styled.div`
  background-color: ${({ theme }) => theme.colors.card};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 20px;
`;

const SectionHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
  flex-wrap: wrap;
`;

const SectionTitle = styled.h3`
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: ${({ theme }) => theme.fonts.display};
  font-size: 1rem;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.primary};
`;

const SubtotalPill = styled.span`
  font-size: 0.82rem;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 999px;
  background-color: rgba(255, 107, 53, 0.14);
  color: ${({ theme }) => theme.colors.primary};
  border: 1px solid rgba(255, 107, 53, 0.35);
`;

const ColumnHeaders = styled.div`
  display: grid;
  grid-template-columns: minmax(160px, 2fr) 90px 120px 120px 76px;
  gap: 10px;
  margin-bottom: 8px;
  padding: 0 2px;

  span {
    font-size: 0.78rem;
    font-weight: 600;
    color: ${({ theme }) => theme.colors.textLight};
  }

  span:nth-child(2),
  span:nth-child(3),
  span:nth-child(4) {
    text-align: center;
  }

  @media (max-width: 680px) {
    display: none;
  }
`;

const RowsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const ItemRow = styled.div`
  display: grid;
  grid-template-columns: minmax(160px, 2fr) 90px 120px 120px 76px;
  gap: 10px;
  align-items: center;

  @media (max-width: 680px) {
    grid-template-columns: 1fr 1fr;
    background-color: ${({ theme }) => theme.colors.surface};
    border: 1px solid ${({ theme }) => theme.colors.border};
    border-radius: 10px;
    padding: 12px;
  }
`;

const FieldWrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;

  @media (max-width: 680px) {
    grid-column: ${({ $fullMobile }) => ($fullMobile ? '1 / -1' : 'auto')};
  }
`;

const MobileLabel = styled.span`
  display: none;
  font-size: 0.75rem;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.textLight};

  @media (max-width: 680px) {
    display: block;
  }
`;

const ItemInput = styled.input`
  width: 100%;
  padding: 9px 11px;
  background-color: ${({ theme }) => theme.colors.inputBg};
  color: ${({ theme }) => theme.colors.text};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 8px;
  font-size: 0.92rem;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;

  &:focus {
    border-color: ${({ theme }) => theme.colors.primary};
    box-shadow: 0 0 0 3px rgba(255, 107, 53, 0.16);
  }
`;

const TotalBox = styled.div`
  padding: 9px 11px;
  background-color: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme, $hasValue }) => ($hasValue ? theme.colors.primary : theme.colors.border)};
  border-radius: 8px;
  font-size: 0.92rem;
  font-weight: 700;
  color: ${({ theme, $hasValue }) => ($hasValue ? theme.colors.primary : theme.colors.textLight)};
  text-align: right;
  font-variant-numeric: tabular-nums;
`;

const ActionsGroup = styled.div`
  min-height: 36px;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 6px;

  @media (max-width: 680px) {
    justify-content: flex-end;
    align-self: end;
    padding-bottom: 1px;
  }
`;

const ActionButton = styled.button`
  width: ${({ $variant }) => ($variant === 'add' ? '28px' : '34px')};
  height: ${({ $variant }) => ($variant === 'add' ? '28px' : '36px')};
  border-radius: ${({ $variant }) => ($variant === 'add' ? '7px' : '8px')};
  border: 1px solid ${({ theme, $variant }) => ($variant === 'add' ? 'transparent' : theme.colors.border)};
  background: ${({ theme, $variant }) =>
    $variant === 'add' ? theme.gradients.button : theme.colors.surface};
  color: ${({ theme, $variant }) => ($variant === 'add' ? theme.colors.white : theme.colors.textLight)};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform 0.15s, border-color 0.15s, color 0.15s, filter 0.15s;

  &:hover {
    transform: translateY(-1px);
    ${({ $variant, theme }) =>
      $variant === 'add'
        ? 'filter: brightness(1.08);'
        : `border-color: ${theme.colors.error}; color: ${theme.colors.error};`}
  }
`;

/**
 * Seção de itens/acessórios adicionais somados ao preço final de venda sugerido.
 */
export const AdditionalItems = ({
  items = [],
  onChangeItem,
  onAddItem,
  onRemoveItem,
}) => {
  const subtotal = calculateAdditionalItemsTotal(items);

  return (
    <SectionWrapper>
      <SectionHeader>
        <SectionTitle>
          <PackagePlus size={18} />
          Itens / Custos Adicionais
        </SectionTitle>
        {subtotal > 0 && (
          <SubtotalPill>+ {formatCurrency(subtotal)}</SubtotalPill>
        )}
      </SectionHeader>

      <ColumnHeaders aria-hidden="true">
        <span>Descrição</span>
        <span>Quantidade</span>
        <span>Preço Unit. (R$)</span>
        <span>Total</span>
        <span />
      </ColumnHeaders>

      <RowsList>
        {items.map((item, index) => {
          const lineTotal = calculateAdditionalItemTotal(item);
          const hasData = Boolean(item.description || item.quantity || item.unitPrice);
          const canRemove = items.length > 1 || hasData;
          const isLast = index === items.length - 1;

          return (
            <ItemRow key={item.id}>
              <FieldWrap $fullMobile>
                <MobileLabel>Descrição</MobileLabel>
                <ItemInput
                  type="text"
                  aria-label="Descrição"
                  placeholder="Ex: Argola, imã, embalagem..."
                  value={item.description}
                  onChange={(e) => onChangeItem(item.id, 'description', e.target.value)}
                />
              </FieldWrap>

              <FieldWrap>
                <MobileLabel>Quantidade</MobileLabel>
                <ItemInput
                  type="number"
                  min="0"
                  step="1"
                  aria-label="Quantidade"
                  placeholder="0"
                  value={item.quantity}
                  onChange={(e) => onChangeItem(item.id, 'quantity', e.target.value)}
                />
              </FieldWrap>

              <FieldWrap>
                <MobileLabel>Preço Unit. (R$)</MobileLabel>
                <ItemInput
                  type="number"
                  min="0"
                  step="0.01"
                  aria-label="Preço unitário"
                  placeholder="0,00"
                  value={item.unitPrice}
                  onChange={(e) => onChangeItem(item.id, 'unitPrice', e.target.value)}
                />
              </FieldWrap>

              <FieldWrap>
                <MobileLabel>Total</MobileLabel>
                <TotalBox $hasValue={lineTotal > 0} data-testid="additional-item-total">
                  {formatCurrency(lineTotal)}
                </TotalBox>
              </FieldWrap>

              <ActionsGroup>
                {canRemove && (
                  <ActionButton
                    type="button"
                    aria-label="Remover linha"
                    title="Remover linha"
                    onClick={() => onRemoveItem(item.id)}
                  >
                    <Trash2 size={16} />
                  </ActionButton>
                )}
                {isLast && (
                  <ActionButton
                    type="button"
                    $variant="add"
                    aria-label="Adicionar linha"
                    title="Adicionar outra linha"
                    onClick={onAddItem}
                  >
                    <Plus size={14} />
                  </ActionButton>
                )}
              </ActionsGroup>
            </ItemRow>
          );
        })}
      </RowsList>
    </SectionWrapper>
  );
};

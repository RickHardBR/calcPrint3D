import React from 'react';
import styled from 'styled-components';
import { Card, Title } from './shared';
import { AdditionalItems } from './AdditionalItems';
import { Calculator } from 'lucide-react';

const SummaryGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 20px;
`;

const SummaryItem = styled.div`
  background: ${({ theme, $highlight }) =>
    $highlight ? theme.gradients.production : theme.colors.card};
  border: 1px solid ${({ theme, $highlight }) => ($highlight ? 'transparent' : theme.colors.border)};
  color: ${({ theme, $highlight }) => ($highlight ? theme.colors.white : theme.colors.text)};
  padding: 16px;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const ItemLabel = styled.span`
  font-size: 0.85rem;
  font-weight: 500;
  color: ${({ theme, $highlight }) => ($highlight ? 'rgba(255, 255, 255, 0.9)' : theme.colors.textLight)};
`;

const ItemValue = styled.span`
  font-size: 1.25rem;
  font-weight: 700;
`;

const FinalPrice = styled.div`
  background: ${({ theme }) => theme.gradients.success};
  color: #ffffff;
  padding: 24px;
  border-radius: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
  box-shadow: 0 8px 24px rgba(16, 185, 129, 0.25);

  @media (max-width: 600px) {
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 8px;
  }
`;

const PriceInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const PriceLabel = styled.span`
  font-size: 1.2rem;
  font-weight: 600;
`;

const PriceHint = styled.span`
  font-size: 0.85rem;
  opacity: 0.92;
`;

const PriceValue = styled.span`
  font-size: 2rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
`;

export const ResultSummary = ({
  costs,
  additionalItems = [],
  onChangeAdditionalItem,
  onAddAdditionalItem,
  onRemoveAdditionalItem,
}) => {
  const formatCurrency = (val) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

  return (
    <Card>
      <Title><Calculator size={20} /> Resumo Financeiro</Title>

      <SummaryGrid>
        <SummaryItem>
          <ItemLabel>Custo de Material (Filamento)</ItemLabel>
          <ItemValue>{formatCurrency(costs.filamentCost)}</ItemValue>
        </SummaryItem>
        <SummaryItem>
          <ItemLabel>Custo de Energia</ItemLabel>
          <ItemValue>{formatCurrency(costs.energyCost)}</ItemValue>
        </SummaryItem>
        <SummaryItem>
          <ItemLabel>Custo de Máquina (Depreciação)</ItemLabel>
          <ItemValue>{formatCurrency(costs.machineCost)}</ItemValue>
        </SummaryItem>
      </SummaryGrid>

      <SummaryGrid>
        <SummaryItem $highlight>
          <ItemLabel $highlight>Custo Total de Produção</ItemLabel>
          <ItemValue>{formatCurrency(costs.totalProductionCost)}</ItemValue>
        </SummaryItem>
        <SummaryItem>
          <ItemLabel>Lucro Líquido Estimado</ItemLabel>
          <ItemValue>{formatCurrency(costs.profitValue)}</ItemValue>
        </SummaryItem>
      </SummaryGrid>

      <AdditionalItems
        items={additionalItems}
        onChangeItem={onChangeAdditionalItem}
        onAddItem={onAddAdditionalItem}
        onRemoveItem={onRemoveAdditionalItem}
      />

      <FinalPrice>
        <PriceInfo>
          <PriceLabel>Preço Final de Venda Sugerido</PriceLabel>
          {costs.additionalItemsTotal > 0 && (
            <PriceHint>
              Inclui {formatCurrency(costs.additionalItemsTotal)} em itens adicionais
            </PriceHint>
          )}
        </PriceInfo>
        <PriceValue>{formatCurrency(costs.suggestedPrice)}</PriceValue>
      </FinalPrice>
    </Card>
  );
};

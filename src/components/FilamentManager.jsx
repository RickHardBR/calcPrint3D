import React, { useMemo, useState } from 'react';
import styled from 'styled-components';
import {
  AlertTriangle,
  Download,
  Package,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Thermometer,
  Trash2,
  X,
} from 'lucide-react';
import { Card, Input, InputGroup, Label, Row, Select, Title } from './shared';
import {
  DEFAULT_FILAMENT_FORM,
  calculateEstimatedMeters,
  generateFilamentStockCsv,
  generateFilamentStockReportHtml,
} from '../utils/filamentsService';
import { formatCurrency } from '../utils/salesReport';

const MATERIAL_TYPES = ['PLA', 'PLA+', 'PETG', 'ABS', 'ASA', 'TPU', 'Nylon', 'Resina', 'Outro'];

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 10px;
  margin-bottom: 18px;
`;

const StatBox = styled.div`
  background-color: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 10px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;

  span {
    font-size: 0.76rem;
    color: ${({ theme }) => theme.colors.textLight};
    font-weight: 600;
  }

  strong {
    font-size: 1.08rem;
    font-weight: 800;
    color: ${({ theme, $accent }) =>
      $accent ? theme.colors[$accent] || $accent : theme.colors.text};
    font-variant-numeric: tabular-nums;
  }
`;

const HeaderRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;
`;

const ActionGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
`;

const ActionBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 9px 13px;
  border-radius: 10px;
  font-size: 0.84rem;
  font-weight: 700;
  cursor: pointer;
  border: 1px solid
    ${({ theme, $primary }) => ($primary ? 'transparent' : theme.colors.border)};
  background: ${({ theme, $primary }) =>
    $primary ? theme.gradients.button : theme.colors.surface};
  color: ${({ theme, $primary }) =>
    $primary ? theme.colors.white : theme.colors.text};
  transition: transform 0.15s, border-color 0.15s, filter 0.15s;

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    ${({ $primary, theme }) =>
      $primary ? 'filter: brightness(1.08);' : `border-color: ${theme.colors.primary};`}
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
`;

const FormGrid = styled.form`
  display: flex;
  flex-direction: column;
  gap: 14px;
`;

const FormActions = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 4px;
`;

const StockList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const StockItem = styled.div`
  background-color: ${({ theme }) => theme.colors.surface};
  border: 1px solid
    ${({ theme, $status }) =>
      $status === 'danger'
        ? theme.colors.danger || '#ef4444'
        : $status === 'warn'
          ? theme.colors.warning || '#f59e0b'
          : theme.colors.border};
  border-radius: 12px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const StockItemTop = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
`;

const StockTitle = styled.div`
  display: flex;
  flex-direction: column;
  gap: 3px;

  strong {
    font-size: 0.98rem;
    color: ${({ theme }) => theme.colors.text};
    display: inline-flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  span {
    font-size: 0.8rem;
    color: ${({ theme }) => theme.colors.textLight};
  }
`;

const CodeTag = styled.span`
  font-size: 0.72rem !important;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 6px;
  background-color: ${({ theme }) => theme.colors.card};
  border: 1px solid ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.text} !important;
`;

const StatusBadge = styled.span`
  font-size: 0.72rem;
  font-weight: 800;
  padding: 2px 8px;
  border-radius: 999px;
  background-color: ${({ $status }) =>
    $status === 'danger'
      ? 'rgba(239, 68, 68, 0.18)'
      : $status === 'warn'
        ? 'rgba(245, 158, 11, 0.18)'
        : 'rgba(16, 185, 129, 0.18)'};
  color: ${({ $status }) =>
    $status === 'danger' ? '#f87171' : $status === 'warn' ? '#fbbf24' : '#34d399'};
`;

const MetaRow = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  font-size: 0.8rem;
  color: ${({ theme }) => theme.colors.textLight};

  span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
`;

const ProgressTrack = styled.div`
  width: 100%;
  height: 8px;
  border-radius: 999px;
  background-color: ${({ theme }) => theme.colors.card};
  overflow: hidden;
`;

const ProgressFill = styled.div`
  height: 100%;
  width: ${({ $pct }) => `${Math.max(0, Math.min(100, $pct))}%`};
  border-radius: 999px;
  background-color: ${({ $status }) =>
    $status === 'danger' ? '#ef4444' : $status === 'warn' ? '#f59e0b' : '#10b981'};
  transition: width 0.25s ease;
`;

const SmallBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid
    ${({ theme, $danger }) =>
      $danger ? 'rgba(239, 68, 68, 0.45)' : theme.colors.border};
  background-color: ${({ theme }) => theme.colors.card};
  color: ${({ theme, $danger }) => ($danger ? '#f87171' : theme.colors.text)};

  &:hover {
    border-color: ${({ theme, $danger }) =>
      $danger ? '#ef4444' : theme.colors.primary};
  }
`;

const Notice = styled.p`
  font-size: 0.84rem;
  margin-top: 8px;
  color: ${({ theme, $error }) =>
    $error ? '#f87171' : theme.colors.success || '#10b981'};
`;

/**
 * Tela de cadastro, controle de estoque (g e metros) e relatório de filamentos.
 */
export const FilamentManager = ({
  filaments = [],
  loading = false,
  onCreate,
  onUpdate,
  onDelete,
  onRestock,
}) => {
  const [form, setForm] = useState(DEFAULT_FILAMENT_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const summary = useMemo(() => {
    const totalGrams = filaments.reduce(
      (acc, f) => acc + (Number(f.stock_grams) || 0),
      0
    );
    const totalMeters = filaments.reduce(
      (acc, f) => acc + (Number(f.remaining_meters) || 0),
      0
    );
    const totalValue = filaments.reduce(
      (acc, f) =>
        acc +
        ((Number(f.stock_grams) || 0) / 1000) * (Number(f.price_per_kg) || 0),
      0
    );
    const lowCount = filaments.filter((f) => {
      const stockG = Number(f.stock_grams) || 0;
      const spoolG = Math.max(1, Number(f.spool_weight_grams) || 1000);
      return stockG <= spoolG * 0.2;
    }).length;

    return { totalGrams, totalMeters, totalValue, lowCount };
  }, [filaments]);

  const handleFieldChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'spool_weight_kg' && !editingId) {
        const kg = Number(String(value).replace(',', '.'));
        if (Number.isFinite(kg) && kg > 0) {
          next.stock_grams = String(Math.round(kg * 1000));
        }
      }
      if (field === 'stock_grams' || field === 'length_meters') {
        const spoolG = (Number(String(next.spool_weight_kg).replace(',', '.')) || 1) * 1000;
        const stockG = Number(String(next.stock_grams).replace(',', '.')) || 0;
        const lenM = Number(String(next.length_meters).replace(',', '.')) || 330;
        next.remaining_meters = String(calculateEstimatedMeters(stockG, spoolG, lenM));
      }
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFeedback(null);
    if (!form.name.trim()) {
      setFeedback({ error: true, text: 'Informe o nome/cor do filamento.' });
      return;
    }

    setSaving(true);
    try {
      const res = editingId
        ? await onUpdate?.(editingId, form)
        : await onCreate?.(form);

      if (res?.error) {
        setFeedback({
          error: true,
          text: res.error.message || 'Não foi possível salvar o filamento.',
        });
      } else {
        setFeedback({
          error: false,
          text: editingId
            ? 'Filamento atualizado com sucesso!'
            : 'Filamento cadastrado no estoque!',
        });
        setForm(DEFAULT_FILAMENT_FORM);
        setEditingId(null);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = (filament) => {
    setEditingId(filament.id);
    setFeedback(null);
    setForm({
      name: filament.name || '',
      brand: filament.brand || '',
      material_type: filament.material_type || 'PLA',
      code: filament.code || '',
      temp_nozzle_min:
        filament.temp_nozzle_min !== null && filament.temp_nozzle_min !== undefined
          ? String(filament.temp_nozzle_min)
          : '',
      temp_nozzle_max:
        filament.temp_nozzle_max !== null && filament.temp_nozzle_max !== undefined
          ? String(filament.temp_nozzle_max)
          : '',
      temp_bed:
        filament.temp_bed !== null && filament.temp_bed !== undefined
          ? String(filament.temp_bed)
          : '',
      spool_weight_kg: String(
        Number(((Number(filament.spool_weight_grams) || 1000) / 1000).toFixed(2))
      ),
      stock_grams: String(Number(filament.stock_grams) || 0),
      length_meters: String(Number(filament.length_meters) || 330),
      remaining_meters: String(Number(filament.remaining_meters) || 0),
      price_per_kg: String(Number(filament.price_per_kg) || 0),
      supplier: filament.supplier || '',
    });
  };

  const handlePrintStockReport = () => {
    const html = generateFilamentStockReportHtml({
      filaments,
      dateStr: new Date().toLocaleDateString('pt-BR'),
    });
    const win = window.open('', '_blank', 'width=960,height=720');
    if (!win) return;
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
  };

  const handleExportCsv = () => {
    const csv = generateFilamentStockCsv({ filaments });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'estoque-filamentos-fenix-calc.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <Card>
        <HeaderRow>
          <Title style={{ marginBottom: 0 }}>
            <Package size={20} />
            {editingId ? 'Editar Filamento' : 'Cadastrar Novo Filamento'}
          </Title>
          <ActionGroup>
            <ActionBtn type="button" onClick={handlePrintStockReport}>
              <Printer size={15} />
              Relatório PDF do Estoque
            </ActionBtn>
            <ActionBtn type="button" onClick={handleExportCsv}>
              <Download size={15} />
              Exportar CSV
            </ActionBtn>
          </ActionGroup>
        </HeaderRow>

        <StatsGrid>
          <StatBox>
            <span>Filamentos Cadastrados</span>
            <strong>{filaments.length}</strong>
          </StatBox>
          <StatBox>
            <span>Peso Total em Estoque</span>
            <strong>{(summary.totalGrams / 1000).toFixed(2)} kg</strong>
          </StatBox>
          <StatBox>
            <span>Metros Disponíveis</span>
            <strong>{summary.totalMeters.toFixed(0)} m</strong>
          </StatBox>
          <StatBox $accent="success">
            <span>Valor em Estoque</span>
            <strong>{formatCurrency(summary.totalValue)}</strong>
          </StatBox>
          {summary.lowCount > 0 && (
            <StatBox $accent="#f59e0b">
              <span>Estoque Baixo / Esgotado</span>
              <strong>{summary.lowCount}</strong>
            </StatBox>
          )}
        </StatsGrid>

        <FormGrid onSubmit={handleSubmit}>
          <Row>
            <InputGroup>
              <Label htmlFor="fil-name">Nome / Cor do Filamento *</Label>
              <Input
                id="fil-name"
                type="text"
                placeholder="Ex: PLA Silk Preto"
                value={form.name}
                onChange={(e) => handleFieldChange('name', e.target.value)}
                required
              />
            </InputGroup>
            <InputGroup>
              <Label htmlFor="fil-brand">Marca</Label>
              <Input
                id="fil-brand"
                type="text"
                placeholder="Ex: 3D Lab, Voolt3D, Esun"
                value={form.brand}
                onChange={(e) => handleFieldChange('brand', e.target.value)}
              />
            </InputGroup>
            <InputGroup>
              <Label htmlFor="fil-type">Material</Label>
              <Select
                id="fil-type"
                value={form.material_type}
                onChange={(e) => handleFieldChange('material_type', e.target.value)}
              >
                {MATERIAL_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </InputGroup>
            <InputGroup>
              <Label htmlFor="fil-code">Código / SKU</Label>
              <Input
                id="fil-code"
                type="text"
                placeholder="Ex: PLA-BLK-01"
                value={form.code}
                onChange={(e) => handleFieldChange('code', e.target.value)}
              />
            </InputGroup>
          </Row>

          <Row>
            <InputGroup>
              <Label htmlFor="fil-tmin">Temp. Bico Mín. (°C)</Label>
              <Input
                id="fil-tmin"
                type="number"
                value={form.temp_nozzle_min}
                onChange={(e) => handleFieldChange('temp_nozzle_min', e.target.value)}
              />
            </InputGroup>
            <InputGroup>
              <Label htmlFor="fil-tmax">Temp. Bico Máx. (°C)</Label>
              <Input
                id="fil-tmax"
                type="number"
                value={form.temp_nozzle_max}
                onChange={(e) => handleFieldChange('temp_nozzle_max', e.target.value)}
              />
            </InputGroup>
            <InputGroup>
              <Label htmlFor="fil-tbed">Temp. Mesa (°C)</Label>
              <Input
                id="fil-tbed"
                type="number"
                value={form.temp_bed}
                onChange={(e) => handleFieldChange('temp_bed', e.target.value)}
              />
            </InputGroup>
            <InputGroup>
              <Label htmlFor="fil-price">Preço por kg (R$)</Label>
              <Input
                id="fil-price"
                type="number"
                step="0.01"
                value={form.price_per_kg}
                onChange={(e) => handleFieldChange('price_per_kg', e.target.value)}
              />
            </InputGroup>
          </Row>

          <Row>
            <InputGroup>
              <Label htmlFor="fil-kg">Peso do Carretel (kg)</Label>
              <Input
                id="fil-kg"
                type="number"
                step="0.05"
                value={form.spool_weight_kg}
                onChange={(e) => handleFieldChange('spool_weight_kg', e.target.value)}
              />
            </InputGroup>
            <InputGroup>
              <Label htmlFor="fil-stock-g">Estoque Atual (g)</Label>
              <Input
                id="fil-stock-g"
                type="number"
                step="1"
                value={form.stock_grams}
                onChange={(e) => handleFieldChange('stock_grams', e.target.value)}
              />
            </InputGroup>
            <InputGroup>
              <Label htmlFor="fil-meters">Metros por Rolo (m)</Label>
              <Input
                id="fil-meters"
                type="number"
                step="1"
                value={form.length_meters}
                onChange={(e) => handleFieldChange('length_meters', e.target.value)}
              />
            </InputGroup>
            <InputGroup>
              <Label htmlFor="fil-rem-m">Metros Restantes (m)</Label>
              <Input
                id="fil-rem-m"
                type="number"
                step="0.1"
                value={form.remaining_meters}
                onChange={(e) => handleFieldChange('remaining_meters', e.target.value)}
              />
            </InputGroup>
          </Row>

          <FormActions>
            <ActionBtn type="submit" $primary disabled={saving}>
              <Plus size={16} />
              {saving
                ? 'Salvando...'
                : editingId
                  ? 'Salvar Alterações'
                  : 'Cadastrar Filamento'}
            </ActionBtn>
            {editingId && (
              <ActionBtn
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(DEFAULT_FILAMENT_FORM);
                  setFeedback(null);
                }}
              >
                <X size={15} />
                Cancelar Edição
              </ActionBtn>
            )}
          </FormActions>

          {feedback && (
            <Notice role="status" $error={feedback.error}>
              {feedback.text}
            </Notice>
          )}
        </FormGrid>
      </Card>

      <Card>
        <Title>
          <Package size={20} />
          Filamentos em Estoque ({filaments.length})
        </Title>

        {loading ? (
          <p>Carregando filamentos...</p>
        ) : filaments.length === 0 ? (
          <p style={{ opacity: 0.75, fontSize: '0.9rem' }}>
            Nenhum filamento cadastrado ainda. Cadastre seus rolos acima para controlar o estoque automaticamente nas impressões.
          </p>
        ) : (
          <StockList>
            {filaments.map((f) => {
              const stockG = Number(f.stock_grams) || 0;
              const spoolG = Math.max(1, Number(f.spool_weight_grams) || 1000);
              const pct = Math.min(100, Math.round((stockG / spoolG) * 100));
              const status = stockG <= 0 ? 'danger' : pct <= 20 ? 'warn' : 'ok';
              const statusLabel =
                status === 'danger'
                  ? 'Esgotado'
                  : status === 'warn'
                    ? 'Estoque Baixo'
                    : 'Disponível';

              return (
                <StockItem key={f.id} $status={status}>
                  <StockItemTop>
                    <StockTitle>
                      <strong>
                        {f.name}
                        {f.code && <CodeTag>{f.code}</CodeTag>}
                        <StatusBadge $status={status}>{statusLabel}</StatusBadge>
                      </strong>
                      <span>
                        {f.brand || 'Sem marca'} · {f.material_type} ·{' '}
                        {formatCurrency(f.price_per_kg)}/kg
                      </span>
                    </StockTitle>

                    <ActionGroup>
                      <SmallBtn
                        type="button"
                        onClick={() => onRestock?.(f, spoolG)}
                        title={`Adicionar +${(spoolG / 1000).toFixed(2)}kg ao estoque`}
                      >
                        <RefreshCw size={13} />
                        +{(spoolG / 1000).toFixed(1)}kg
                      </SmallBtn>
                      <SmallBtn type="button" onClick={() => handleStartEdit(f)}>
                        <Pencil size={13} />
                        Editar
                      </SmallBtn>
                      <SmallBtn
                        type="button"
                        $danger
                        onClick={() => onDelete?.(f.id)}
                      >
                        <Trash2 size={13} />
                        Excluir
                      </SmallBtn>
                    </ActionGroup>
                  </StockItemTop>

                  <MetaRow>
                    <span>
                      <Thermometer size={14} />
                      Bico: {f.temp_nozzle_min ?? '?'}–{f.temp_nozzle_max ?? '?'}°C · Mesa:{' '}
                      {f.temp_bed ?? '?'}°C
                    </span>
                    <span>
                      <strong>{stockG.toFixed(0)} g</strong> ({(stockG / 1000).toFixed(2)} kg)
                    </span>
                    <span>
                      <strong>{(Number(f.remaining_meters) || 0).toFixed(1)} m</strong> restantes
                    </span>
                    {status !== 'ok' && (
                      <span style={{ color: status === 'danger' ? '#f87171' : '#fbbf24' }}>
                        <AlertTriangle size={14} />
                        {status === 'danger'
                          ? 'Sem filamento disponível'
                          : 'Considere repor este filamento'}
                      </span>
                    )}
                  </MetaRow>

                  <ProgressTrack>
                    <ProgressFill $pct={pct} $status={status} />
                  </ProgressTrack>
                </StockItem>
              );
            })}
          </StockList>
        )}
      </Card>
    </>
  );
};

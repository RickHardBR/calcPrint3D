import React, { useEffect, useMemo, useRef, useState } from 'react';
import styled from 'styled-components';
import {
  Check,
  Copy,
  Download,
  FileText,
  ListPlus,
  MessageCircle,
  Pencil,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { Card, Input, InputGroup, Label, Title } from './shared';
import { SellerProfileForm } from './SellerProfileForm';
import { PrintImageModal } from './PrintImageModal';
import {
  buildSaleEntry,
  copyTextToClipboard,
  formatClientDuration,
  formatClientWeight,
  formatCurrency,
  formatPrintDuration,
  formatWeight,
  generateClientReportText,
  generatePrintableReportHtml,
  generateSellerCsv,
  generateSellerReportText,
  getEntryClientKey,
  getEntryClientLabel,
  getEntryTotalBaseSalePrice,
  getEntryUnitBaseSalePrice,
  groupEntriesByClient,
  summarizeSalesEntries,
} from '../utils/salesReport';
import { generateClientReportPdfBlob } from '../utils/pdfReport';
import {
  EMPTY_SELLER_PROFILE,
  getPdfFileName,
  getReportBrandName,
  hasCustomSellerData,
  isSafeImageDataUrl,
} from '../utils/sellerProfile';

const ControlsRow = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.8fr) minmax(0, 1.3fr) 82px auto;
  gap: 12px;
  align-items: end;
  margin-bottom: 16px;

  > * {
    min-width: 0;
    margin-bottom: 0;
  }

  input {
    width: 100%;
    min-width: 0;
  }

  @media (max-width: 760px) {
    grid-template-columns: minmax(0, 1fr) 96px;

    > *:first-child,
    > *:last-child {
      grid-column: 1 / -1;
      width: 100%;
    }
  }

  @media (max-width: 520px) {
    grid-template-columns: 1fr;
  }
`;

const FormActionButtons = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;

  @media (max-width: 760px) {
    > button:first-child {
      flex: 1;
    }
  }
`;

const AddListButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 11px 16px;
  height: 41px;
  border: none;
  border-radius: 10px;
  background: ${({ theme, $saving }) =>
    $saving ? theme.gradients.success : theme.gradients.button};
  color: ${({ theme }) => theme.colors.white};
  font-size: 0.92rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: transform 0.15s, filter 0.15s;

  &:hover {
    transform: translateY(-1px);
    filter: brightness(1.08);
  }
`;

const CancelFormButton = styled.button`
  width: 41px;
  height: 41px;
  border-radius: 10px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  background-color: ${({ theme }) => theme.colors.card};
  color: ${({ theme }) => theme.colors.textLight};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;

  &:hover {
    border-color: ${({ theme }) => theme.colors.error};
    color: ${({ theme }) => theme.colors.error};
  }
`;

const ListCard = styled.div`
  background-color: ${({ theme }) => theme.colors.card};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 12px;
  padding: 14px 16px;
  margin-bottom: 20px;
`;

const ListHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: wrap;
`;

const ListTitle = styled.h3`
  font-family: ${({ theme }) => theme.fonts.display};
  font-size: 0.98rem;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.text};
`;

const ListHeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
`;

const ClearButton = styled.button`
  background: transparent;
  border: 1px solid ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.textLight};
  border-radius: 8px;
  padding: 5px 10px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;

  &:hover {
    border-color: ${({ theme }) => theme.colors.error};
    color: ${({ theme }) => theme.colors.error};
  }
`;

const ListItems = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const ListItemRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background-color: ${({ theme }) => theme.colors.surface};
  border: 1.5px solid ${({ theme, $editing }) => ($editing ? theme.colors.primary : theme.colors.border)};
  flex-wrap: wrap;
`;

const ListItemInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;

  strong {
    font-size: 0.94rem;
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

const EditingPill = styled.em`
  font-style: normal;
  font-size: 0.7rem;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background-color: rgba(255, 107, 53, 0.15);
  color: ${({ theme }) => theme.colors.primary};
  border: 1px solid rgba(255, 107, 53, 0.38);
`;

const ListItemRight = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const SaleBadge = styled.span`
  font-size: 0.94rem;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.success};
  font-variant-numeric: tabular-nums;
`;

const EditBtn = styled.button`
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid ${({ theme, $active }) => ($active ? theme.colors.primary : theme.colors.border)};
  background-color: ${({ theme }) => theme.colors.card};
  color: ${({ theme, $active }) => ($active ? theme.colors.primary : theme.colors.textLight)};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  &:hover {
    border-color: ${({ theme }) => theme.colors.primary};
    color: ${({ theme }) => theme.colors.primary};
  }
`;

const RemoveBtn = styled.button`
  width: 32px;
  height: 32px;
  border-radius: 8px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  background-color: ${({ theme }) => theme.colors.card};
  color: ${({ theme }) => theme.colors.textLight};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  &:hover {
    border-color: ${({ theme }) => theme.colors.error};
    color: ${({ theme }) => theme.colors.error};
  }
`;

const ModeHint = styled.p`
  font-size: 0.84rem;
  color: ${({ theme }) => theme.colors.textLight};
  margin-bottom: 16px;
`;

const TabsBar = styled.div`
  display: flex;
  gap: 8px;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  margin-bottom: 16px;
  flex-wrap: wrap;
`;

const TabButton = styled.button`
  padding: 10px 14px;
  border: none;
  border-bottom: 2px solid ${({ theme, $active }) => ($active ? theme.colors.primary : 'transparent')};
  background: transparent;
  color: ${({ theme, $active }) => ($active ? theme.colors.primary : theme.colors.textLight)};
  font-size: 0.9rem;
  font-weight: ${({ $active }) => ($active ? 700 : 600)};
  cursor: pointer;
  transition: color 0.15s, border-color 0.15s;

  &:hover {
    color: ${({ theme }) => theme.colors.text};
  }
`;

const PreviewBox = styled.div`
  background-color: ${({ theme }) => theme.colors.card};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: 12px;
  padding: 16px;
`;

const TableWrap = styled.div`
  overflow-x: auto;
  margin-bottom: 16px;
`;

const ReportTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 0.88rem;

  th {
    text-align: left;
    padding: 9px 10px;
    color: ${({ theme }) => theme.colors.textLight};
    font-size: 0.78rem;
    font-weight: 700;
    border-bottom: 1px solid ${({ theme }) => theme.colors.border};
    white-space: nowrap;
  }

  td {
    padding: 10px;
    border-bottom: 1px solid ${({ theme }) => theme.colors.border};
    color: ${({ theme }) => theme.colors.text};
    vertical-align: top;
  }

  th.num,
  td.num {
    text-align: right;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  tbody tr:last-child td {
    border-bottom: none;
  }

  tfoot tr td {
    background-color: ${({ theme }) => theme.colors.surface};
    border-top: 2px solid ${({ theme }) => theme.colors.border};
    border-bottom: none;
    font-weight: 700;
    color: ${({ theme }) => theme.colors.text};
  }
`;

const SubDetail = styled.div`
  font-size: 0.78rem;
  color: ${({ theme }) => theme.colors.textLight};
  margin-top: 3px;
`;

const ClientTotalBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  border-radius: 10px;
  background: ${({ theme }) => theme.gradients.success};
  color: #ffffff;
  margin-bottom: 16px;

  span {
    font-weight: 600;
    font-size: 1rem;
  }

  strong {
    font-size: 1.4rem;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
`;

const SellerStatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 10px;
  margin-bottom: 16px;
`;

const SellerStat = styled.div`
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
    font-size: 1.05rem;
    font-weight: 800;
    color: ${({ theme, $accent }) => ($accent ? theme.colors[$accent] : theme.colors.text)};
    font-variant-numeric: tabular-nums;
  }
`;

const ActionsRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
`;

const ExtraRow = styled.tr`
  td {
    background-color: ${({ theme }) => theme.colors.surface};
    color: ${({ theme }) => theme.colors.textLight};
    font-size: 0.84rem;
  }

  td:first-child {
    padding-left: 24px;
  }
`;

const ReportActionBtn = styled.button`
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 14px;
  border-radius: 10px;
  font-size: 0.86rem;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid ${({ theme, $primary, $whatsapp }) =>
    $primary || $whatsapp ? 'transparent' : theme.colors.border};
  background: ${({ theme, $primary, $whatsapp }) =>
    $whatsapp
      ? theme.gradients.success
      : $primary
        ? theme.gradients.button
        : theme.colors.surface};
  color: ${({ theme, $primary, $whatsapp }) =>
    $primary || $whatsapp ? theme.colors.white : theme.colors.text};
  transition: transform 0.15s, border-color 0.15s, filter 0.15s;

  &:hover {
    transform: translateY(-1px);
    ${({ $primary, $whatsapp, theme }) =>
      $primary || $whatsapp
        ? 'filter: brightness(1.08);'
        : `border-color: ${theme.colors.primary};`}
  }

  &[data-tip]:hover::after,
  &[data-tip]:focus::after,
  &[data-tip]:focus-visible::after {
    content: attr(data-tip);
    position: absolute;
    bottom: calc(100% + 8px);
    left: 50%;
    transform: translateX(-50%);
    background-color: ${({ theme }) => (theme.mode === 'dark' ? '#0b1120' : '#0f172a')};
    color: #f8fafc;
    border: 1px solid ${({ theme }) => theme.colors.primary};
    border-radius: 8px;
    padding: 6px 10px;
    font-size: 0.78rem;
    font-weight: 600;
    white-space: nowrap;
    z-index: 30;
    pointer-events: none;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.3);
  }
`;

const Notice = styled.p`
  margin-top: 10px;
  font-size: 0.82rem;
  color: ${({ theme }) => theme.colors.warning};
`;

const CustomBrandBanner = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  margin-bottom: 14px;
  border-radius: 10px;
  background-color: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
`;

const CustomBrandLogo = styled.img`
  width: 44px;
  height: 44px;
  border-radius: 8px;
  object-fit: contain;
  background-color: #ffffff;
  padding: 2px;
  flex-shrink: 0;
`;

const CustomBrandMeta = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;

  strong {
    font-size: 0.95rem;
    color: ${({ theme }) => theme.colors.text};
  }

  span {
    font-size: 0.8rem;
    color: ${({ theme }) => theme.colors.textLight};
  }
`;

const NotesPreview = styled.div`
  margin-bottom: 14px;
  padding: 10px 12px;
  border-radius: 8px;
  background-color: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  font-size: 0.84rem;
  color: ${({ theme }) => theme.colors.textLight};

  strong {
    color: ${({ theme }) => theme.colors.text};
  }
`;

const FilterBar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 14px;
  padding: 10px 12px;
  border-radius: 10px;
  background-color: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
`;

const FilterLabel = styled.span`
  font-size: 0.8rem;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.textLight};
  margin-right: 4px;
`;

const ClientChip = styled.button`
  padding: 5px 11px;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid ${({ theme, $active }) => ($active ? 'transparent' : theme.colors.border)};
  background: ${({ theme, $active }) =>
    $active ? theme.gradients.button : theme.colors.card};
  color: ${({ theme, $active }) => ($active ? theme.colors.white : theme.colors.text)};
  transition: transform 0.12s, border-color 0.15s;

  &:hover {
    transform: translateY(-1px);
    ${({ $active, theme }) => (!$active ? `border-color: ${theme.colors.primary};` : '')}
  }
`;

const ActiveClientBanner = styled.div`
  font-size: 0.86rem;
  color: ${({ theme }) => theme.colors.textLight};
  margin-bottom: 12px;

  strong {
    color: ${({ theme }) => theme.colors.text};
  }
`;

/**
 * Gerador de lista de venda e relatórios separados para o cliente (sem custos) e vendedor (com todos os custos).
 */
export const SalesReport = ({
  currentEntryData,
  salesList = [],
  onAddToList,
  onRemoveFromList,
  onRemoveClientFromList,
  onClearList,
  sellerProfile = EMPTY_SELLER_PROFILE,
  onChangeSellerProfile,
  onResetSellerProfile,
  pieceName: controlledPieceName,
  onPieceNameChange,
  clientName: controlledClientName,
  onClientNameChange,
  pieceQuantity: controlledPieceQuantity,
  onPieceQuantityChange,
  editingSaleId = null,
  onStartEditItem,
  onSaveEditItem,
  onCancelEditItem,
  isAdmin = false,
  clientFilamentMultiplier = 1,
}) => {
  const [localPieceName, setLocalPieceName] = useState('');
  const [localClientName, setLocalClientName] = useState('');
  const [localPieceQuantity, setLocalPieceQuantity] = useState('1');

  const pieceName =
    controlledPieceName !== undefined ? controlledPieceName : localPieceName;
  const setPieceName = onPieceNameChange || setLocalPieceName;

  const clientName =
    controlledClientName !== undefined ? controlledClientName : localClientName;
  const setClientName = onClientNameChange || setLocalClientName;

  const pieceQuantity =
    controlledPieceQuantity !== undefined ? controlledPieceQuantity : localPieceQuantity;
  const setPieceQuantity = onPieceQuantityChange || setLocalPieceQuantity;

  const [activeTab, setActiveTab] = useState('client');
  const [selectedClientKey, setSelectedClientKey] = useState(null);
  const [sellerFilterKey, setSellerFilterKey] = useState('__all__');
  const [copiedTab, setCopiedTab] = useState(null);
  const [actionNotice, setActionNotice] = useState('');
  const [printModalType, setPrintModalType] = useState(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const clientGroups = useMemo(() => groupEntriesByClient(salesList), [salesList]);

  const currentSingleEntry = useMemo(
    () =>
      buildSaleEntry({
        id: 'current',
        name: pieceName,
        clientName,
        quantity: pieceQuantity,
        ...currentEntryData,
      }),
    [pieceName, clientName, pieceQuantity, currentEntryData]
  );

  const activeClientGroup = useMemo(() => {
    if (salesList.length === 0) return null;
    return clientGroups.find((g) => g.key === selectedClientKey) || clientGroups[0] || null;
  }, [salesList.length, clientGroups, selectedClientKey]);

  const clientEntries = useMemo(
    () => (activeClientGroup ? activeClientGroup.entries : [currentSingleEntry]),
    [activeClientGroup, currentSingleEntry]
  );

  const activeClientName = activeClientGroup
    ? activeClientGroup.clientName
    : clientName.trim();
  const activeClientKey = activeClientGroup ? activeClientGroup.key : null;

  const clientSummary = useMemo(
    () => summarizeSalesEntries(clientEntries),
    [clientEntries]
  );

  const validSellerKey = useMemo(() => {
    if (salesList.length === 0 || sellerFilterKey === '__all__') return '__all__';
    return clientGroups.some((g) => g.key === sellerFilterKey) ? sellerFilterKey : '__all__';
  }, [salesList.length, sellerFilterKey, clientGroups]);

  const sellerEntries = useMemo(() => {
    if (salesList.length === 0) return [currentSingleEntry];
    if (validSellerKey === '__all__') return salesList;
    return clientGroups.find((g) => g.key === validSellerKey)?.entries || salesList;
  }, [salesList, validSellerKey, clientGroups, currentSingleEntry]);

  const sellerClientName = useMemo(() => {
    if (salesList.length === 0) return clientName.trim();
    if (validSellerKey === '__all__') {
      return clientGroups.length > 1
        ? 'Todos os clientes'
        : clientGroups[0]?.clientName || '';
    }
    return clientGroups.find((g) => g.key === validSellerKey)?.clientName || '';
  }, [salesList.length, validSellerKey, clientGroups, clientName]);

  const sellerSummary = useMemo(
    () => summarizeSalesEntries(sellerEntries),
    [sellerEntries]
  );

  const handleAddCurrentPiece = () => {
    const entry = buildSaleEntry({
      id: Date.now(),
      name: pieceName,
      clientName,
      quantity: pieceQuantity,
      ...currentEntryData,
    });
    onAddToList(entry);
    setSelectedClientKey(getEntryClientKey(entry));
    setPieceName('');
    setPieceQuantity('1');
  };

  const handleSaveEdit = () => {
    const updated = onSaveEditItem?.();
    if (updated) {
      setSelectedClientKey(getEntryClientKey(updated));
    }
  };

  const handleCopyReport = async (type) => {
    setActionNotice('');
    const dateStr = new Date().toLocaleDateString('pt-BR');
    const text =
      type === 'seller'
        ? generateSellerReportText({
            entries: sellerEntries,
            clientName: sellerClientName,
            dateStr,
            sellerProfile,
          })
        : generateClientReportText({
            entries: clientEntries,
            clientName: activeClientName,
            dateStr,
            sellerProfile,
            clientFilamentMultiplier,
          });

    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedTab(type);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedTab(null), 2000);
      return;
    }

    setActionNotice(
      'Não foi possível copiar automaticamente neste navegador. Use "Enviar no WhatsApp" ou "Imprimir / Salvar PDF".'
    );
  };

  const handleOpenWhatsApp = async () => {
    setActionNotice('');
    const dateStr = new Date().toLocaleDateString('pt-BR');
    const fileName = getPdfFileName(sellerProfile, activeClientName);
    const brandName = getReportBrandName(sellerProfile);
    const pdfBlob = generateClientReportPdfBlob({
      entries: clientEntries,
      clientName: activeClientName,
      dateStr,
      sellerProfile,
      clientFilamentMultiplier,
    });
    const shareMessage = `Olá${activeClientName ? ` ${activeClientName}` : ''}! Segue o orçamento em PDF de ${brandName} (Total: ${formatCurrency(
      clientSummary.totalSalePrice
    )}).`;

    if (
      typeof File !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      navigator.canShare &&
      navigator.share
    ) {
      const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });
      if (navigator.canShare({ files: [pdfFile] })) {
        try {
          await navigator.share({
            title: `Orçamento - ${brandName}`,
            text: shareMessage,
            files: [pdfFile],
          });
          return;
        } catch (err) {
          if (err?.name === 'AbortError') return;
        }
      }
    }

    const url = URL.createObjectURL(pdfBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
    const win = window.open(waUrl, '_blank', 'noopener,noreferrer');
    if (win) {
      setActionNotice(
        `PDF baixado (${fileName})! No WhatsApp aberto, anexe o arquivo baixado para enviar o PDF ao cliente.`
      );
    } else {
      setActionNotice(
        `PDF baixado (${fileName})! Libere os pop-ups ou abra o WhatsApp manualmente e anexe o arquivo baixado.`
      );
    }
  };

  const handlePrintReport = (type, attachmentImage = null) => {
    setActionNotice('');
    const isSeller = type === 'seller';
    const html = generatePrintableReportHtml({
      type,
      entries: isSeller ? sellerEntries : clientEntries,
      clientName: isSeller ? sellerClientName : activeClientName,
      dateStr: new Date().toLocaleDateString('pt-BR'),
      sellerProfile,
      attachmentImage,
      clientFilamentMultiplier,
    });

    const win = window.open('', '_blank', 'width=960,height=720');
    if (!win) {
      setActionNotice('Pop-up bloqueado pelo navegador. Libere os pop-ups para imprimir ou salvar em PDF.');
      return;
    }

    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();

    if (attachmentImage?.dataUrl) {
      let printed = false;
      const triggerPrint = () => {
        if (printed) return;
        printed = true;
        win.print();
      };
      win.onload = triggerPrint;
      setTimeout(triggerPrint, 350);
    } else {
      win.print();
    }
  };

  const handleExportCsv = () => {
    const csv = generateSellerCsv({
      entries: sellerEntries,
      clientName: sellerClientName,
      dateStr: new Date().toLocaleDateString('pt-BR'),
      sellerProfile,
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'relatorio-vendedor-fenix-calc.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const customSellerVisible = hasCustomSellerData(sellerProfile);
  const sellerMetaPreview = [
    (sellerProfile?.phone || '').trim(),
    (sellerProfile?.contact || '').trim(),
    (sellerProfile?.document || '').trim(),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Card>
      <Title><FileText size={20} /> Relatório e Lista de Venda</Title>

      <SellerProfileForm
        profile={sellerProfile}
        onChangeProfile={onChangeSellerProfile}
        onResetProfile={onResetSellerProfile}
      />

      <ControlsRow>
        <InputGroup>
          <Label htmlFor="sale-piece-name">Nome da Peça / Projeto</Label>
          <Input
            id="sale-piece-name"
            type="text"
            placeholder="Ex: Suporte de fone, Chaveiro..."
            value={pieceName}
            onChange={(e) => setPieceName(e.target.value)}
          />
        </InputGroup>

        <InputGroup>
          <Label htmlFor="sale-client-name">Cliente (Opcional)</Label>
          <Input
            id="sale-client-name"
            type="text"
            placeholder="Nome do cliente"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
          />
        </InputGroup>

        <InputGroup>
          <Label htmlFor="sale-piece-qty">Qtd.</Label>
          <Input
            id="sale-piece-qty"
            type="number"
            min="1"
            step="1"
            value={pieceQuantity}
            onChange={(e) => setPieceQuantity(e.target.value)}
          />
        </InputGroup>

        <FormActionButtons>
          {editingSaleId !== null ? (
            <>
              <AddListButton type="button" $saving onClick={handleSaveEdit}>
                <Check size={18} />
                Salvar Alterações
              </AddListButton>
              <CancelFormButton
                type="button"
                aria-label="Cancelar edição"
                title="Cancelar edição"
                onClick={onCancelEditItem}
              >
                <X size={18} />
              </CancelFormButton>
            </>
          ) : (
            <AddListButton type="button" onClick={handleAddCurrentPiece}>
              <ListPlus size={18} />
              Adicionar Peça à Lista
            </AddListButton>
          )}
        </FormActionButtons>
      </ControlsRow>

      {salesList.length > 0 ? (
        <ListCard>
          <ListHeader>
            <ListTitle>Lista de Venda ({salesList.length} {salesList.length === 1 ? 'item' : 'itens'})</ListTitle>
            <ListHeaderActions>
              {clientGroups.length > 1 && activeClientKey && onRemoveClientFromList && (
                <ClearButton
                  type="button"
                  onClick={() => onRemoveClientFromList(activeClientKey)}
                >
                  Limpar cliente
                </ClearButton>
              )}
              <ClearButton type="button" onClick={onClearList}>
                {clientGroups.length > 1 ? 'Limpar tudo' : 'Limpar Lista'}
              </ClearButton>
            </ListHeaderActions>
          </ListHeader>
          <ListItems>
            {salesList.map((item) => {
              const isEditing = item.id === editingSaleId;
              return (
                <ListItemRow key={item.id} $editing={isEditing}>
                  <ListItemInfo>
                    <strong>
                      {item.name} ({item.quantity}x)
                      {isEditing && <EditingPill>Editando</EditingPill>}
                    </strong>
                    <span>
                      Cliente: {getEntryClientLabel(item)} · Unit.: {formatCurrency(item.unitCosts.suggestedPrice)} · {item.printerName}
                    </span>
                  </ListItemInfo>
                  <ListItemRight>
                    <SaleBadge>{formatCurrency(item.totals.salePrice)}</SaleBadge>
                    {onStartEditItem && (
                      <EditBtn
                        type="button"
                        $active={isEditing}
                        aria-label={`Editar ${item.name}`}
                        title="Editar todos os campos desta peça"
                        onClick={() => onStartEditItem(item)}
                      >
                        <Pencil size={15} />
                      </EditBtn>
                    )}
                    <RemoveBtn
                      type="button"
                      aria-label={`Remover ${item.name} da lista`}
                      title="Remover da lista"
                      onClick={() => onRemoveFromList(item.id)}
                    >
                      <Trash2 size={15} />
                    </RemoveBtn>
                  </ListItemRight>
                </ListItemRow>
              );
            })}
          </ListItems>
        </ListCard>
      ) : (
        <ModeHint>
          Exibindo os relatórios com base no cálculo atual acima. Adicione peças para montar uma lista com vários itens.
        </ModeHint>
      )}

      <TabsBar role="tablist" aria-label="Tipo de relatório">
        <TabButton
          type="button"
          role="tab"
          id="tab-client"
          aria-selected={activeTab === 'client'}
          $active={activeTab === 'client'}
          onClick={() => setActiveTab('client')}
        >
          Relatório do Cliente (Sem Custos)
        </TabButton>
        <TabButton
          type="button"
          role="tab"
          id="tab-seller"
          aria-selected={activeTab === 'seller'}
          $active={activeTab === 'seller'}
          onClick={() => setActiveTab('seller')}
        >
          Relatório do Vendedor (Com Custos)
        </TabButton>
      </TabsBar>

      {activeTab === 'client' ? (
        <PreviewBox role="tabpanel" aria-labelledby="tab-client">
          {clientGroups.length > 1 && (
            <FilterBar role="group" aria-label="Selecionar cliente do orçamento">
              <FilterLabel>Orçamento para:</FilterLabel>
              {clientGroups.map((group) => (
                <ClientChip
                  key={group.key}
                  type="button"
                  $active={group.key === activeClientKey}
                  aria-pressed={group.key === activeClientKey}
                  onClick={() => setSelectedClientKey(group.key)}
                >
                  {group.label} ({group.entries.length})
                </ClientChip>
              ))}
            </FilterBar>
          )}

          {customSellerVisible && (
            <CustomBrandBanner>
              {isSafeImageDataUrl(sellerProfile?.logoDataUrl) && (
                <CustomBrandLogo
                  src={sellerProfile.logoDataUrl}
                  alt={`Logo ${getReportBrandName(sellerProfile)}`}
                />
              )}
              <CustomBrandMeta>
                <strong>{getReportBrandName(sellerProfile)}</strong>
                {sellerMetaPreview && <span>{sellerMetaPreview}</span>}
              </CustomBrandMeta>
            </CustomBrandBanner>
          )}

          {activeClientName && (
            <ActiveClientBanner>
              <strong>Cliente:</strong> {activeClientName}
            </ActiveClientBanner>
          )}

          <TableWrap>
            <ReportTable>
              <thead>
                <tr>
                  <th>Item / Descrição</th>
                  <th className="num">Filamento</th>
                  <th className="num">Tempo</th>
                  <th className="num">Qtd.</th>
                  <th className="num">Valor Unit.</th>
                  <th className="num">Valor Total</th>
                </tr>
              </thead>
              <tbody>
                {clientEntries.map((entry) => {
                  const hasExtras =
                    Array.isArray(entry.additionalItems) && entry.additionalItems.length > 0;
                  const unitPrice = hasExtras
                    ? getEntryUnitBaseSalePrice(entry)
                    : Number(entry.unitCosts?.suggestedPrice) || 0;
                  const subtotalPrice = hasExtras
                    ? getEntryTotalBaseSalePrice(entry)
                    : Number(entry.totals?.salePrice) || 0;
                  const unitWeight = formatClientWeight(
                    entry.printWeightGrams,
                    clientFilamentMultiplier
                  );
                  const unitTime = formatClientDuration(
                    (Number(entry.printTimeHours) || 0) * 60 +
                      (Number(entry.printTimeMinutes) || 0)
                  );

                  return (
                    <React.Fragment key={entry.id}>
                      <tr>
                        <td>
                          <strong>{entry.name}</strong>
                        </td>
                        <td className="num">{unitWeight}</td>
                        <td className="num">{unitTime}</td>
                        <td className="num">{entry.quantity}</td>
                        <td className="num">{formatCurrency(unitPrice)}</td>
                        <td className="num"><strong>{formatCurrency(subtotalPrice)}</strong></td>
                      </tr>
                      {hasExtras &&
                        entry.additionalItems.map((ex, idx) => {
                          const exQty =
                            (Number(ex.quantity) || 0) * (Number(entry.quantity) || 1);
                          const exSubtotal =
                            (Number(ex.total) || 0) * (Number(entry.quantity) || 1);
                          return (
                            <ExtraRow key={`${entry.id}-extra-${idx}`}>
                              <td>↳ {ex.description || 'Item adicional'}</td>
                              <td className="num">-</td>
                              <td className="num">-</td>
                              <td className="num">{exQty}</td>
                              <td className="num">{formatCurrency(ex.unitPrice)}</td>
                              <td className="num">{formatCurrency(exSubtotal)}</td>
                            </ExtraRow>
                          );
                        })}
                    </React.Fragment>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td>Totais</td>
                  <td className="num">
                    {formatClientWeight(clientSummary.totalWeightGrams, clientFilamentMultiplier)}
                  </td>
                  <td className="num">{formatClientDuration(clientSummary.totalPrintMinutes)}</td>
                  <td className="num">{clientSummary.totalUnits}</td>
                  <td className="num">—</td>
                  <td className="num">{formatCurrency(clientSummary.totalSalePrice)}</td>
                </tr>
              </tfoot>
            </ReportTable>
          </TableWrap>

          <ClientTotalBar>
            <span>Total a Pagar</span>
            <strong>{formatCurrency(clientSummary.totalSalePrice)}</strong>
          </ClientTotalBar>

          {(sellerProfile?.notes || '').trim() && (
            <NotesPreview>
              <strong>Observações:</strong> {sellerProfile.notes.trim()}
            </NotesPreview>
          )}

          <ActionsRow>
            <ReportActionBtn
              type="button"
              $primary
              data-tip="Enviar texto para o whatsApp"
              onClick={() => handleCopyReport('client')}
            >
              {copiedTab === 'client' ? <Check size={16} /> : <Copy size={16} />}
              {copiedTab === 'client' ? 'Copiado!' : 'Copiar para WhatsApp'}
            </ReportActionBtn>
            <ReportActionBtn
              type="button"
              $whatsapp
              data-tip="Enviar PDF"
              onClick={handleOpenWhatsApp}
            >
              <MessageCircle size={16} />
              Enviar no WhatsApp
            </ReportActionBtn>
            <ReportActionBtn
              type="button"
              onClick={() =>
                isAdmin ? setPrintModalType('client') : handlePrintReport('client', null)
              }
            >
              <Printer size={16} />
              Imprimir / Salvar PDF
            </ReportActionBtn>
          </ActionsRow>
        </PreviewBox>
      ) : (
        <PreviewBox role="tabpanel" aria-labelledby="tab-seller">
          {clientGroups.length > 1 && (
            <FilterBar role="group" aria-label="Filtrar vendas por cliente">
              <FilterLabel>Filtrar vendas:</FilterLabel>
              <ClientChip
                type="button"
                $active={validSellerKey === '__all__'}
                aria-pressed={validSellerKey === '__all__'}
                onClick={() => setSellerFilterKey('__all__')}
              >
                Todos ({salesList.length})
              </ClientChip>
              {clientGroups.map((group) => (
                <ClientChip
                  key={group.key}
                  type="button"
                  $active={validSellerKey === group.key}
                  aria-pressed={validSellerKey === group.key}
                  onClick={() => setSellerFilterKey(group.key)}
                >
                  {group.label} ({group.entries.length})
                </ClientChip>
              ))}
            </FilterBar>
          )}

          <SellerStatsGrid>
            <SellerStat>
              <span>Custo de Produção</span>
              <strong>{formatCurrency(sellerSummary.totalProductionCost)}</strong>
            </SellerStat>
            <SellerStat>
              <span>Itens Adicionais</span>
              <strong>{formatCurrency(sellerSummary.totalAdditionalItems)}</strong>
            </SellerStat>
            <SellerStat>
              <span>Filamento Gasto</span>
              <strong>{formatWeight(sellerSummary.totalWeightGrams)}</strong>
            </SellerStat>
            <SellerStat>
              <span>Tempo Total de Impressão</span>
              <strong>{formatPrintDuration(sellerSummary.totalPrintMinutes)}</strong>
            </SellerStat>
            <SellerStat $accent="primary">
              <span>Lucro Líquido Total</span>
              <strong>{formatCurrency(sellerSummary.totalProfit)}</strong>
            </SellerStat>
            <SellerStat $accent="success">
              <span>Total Vendido</span>
              <strong>{formatCurrency(sellerSummary.totalSalePrice)}</strong>
            </SellerStat>
          </SellerStatsGrid>

          <TableWrap>
            <ReportTable>
              <thead>
                <tr>
                  <th>Peça / Custos Detalhados</th>
                  <th className="num">Qtd.</th>
                  <th className="num">Material</th>
                  <th className="num">Energia</th>
                  <th className="num">Máquina</th>
                  <th className="num">Produção</th>
                  <th className="num">Adicionais</th>
                  <th className="num">Lucro</th>
                  <th className="num">Venda</th>
                </tr>
              </thead>
              <tbody>
                {sellerEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      <strong>{entry.name}</strong>
                      {(entry.clientName || clientGroups.length > 1) && (
                        <SubDetail>Cliente: {getEntryClientLabel(entry)}</SubDetail>
                      )}
                      <SubDetail>
                        {entry.printerName} · {entry.filamentBrandName} {entry.filamentTypeName} · {entry.printWeightGrams}g · {entry.printTimeHours}h {entry.printTimeMinutes}min
                      </SubDetail>
                      {entry.additionalItems.length > 0 && (
                        <SubDetail>
                          Adicionais:{' '}
                          {entry.additionalItems
                            .map(
                              (ex) =>
                                `${ex.description || 'Item'} (${ex.quantity}x ${formatCurrency(ex.unitPrice)} = ${formatCurrency(ex.total)})`
                            )
                            .join(', ')}
                        </SubDetail>
                      )}
                    </td>
                    <td className="num">{entry.quantity}</td>
                    <td className="num">{formatCurrency(entry.totals.filamentCost)}</td>
                    <td className="num">{formatCurrency(entry.totals.energyCost)}</td>
                    <td className="num">{formatCurrency(entry.totals.machineCost)}</td>
                    <td className="num">{formatCurrency(entry.totals.totalProductionCost)}</td>
                    <td className="num">{formatCurrency(entry.totals.additionalItemsTotal)}</td>
                    <td className="num">{formatCurrency(entry.totals.profitValue)}</td>
                    <td className="num"><strong>{formatCurrency(entry.totals.salePrice)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </ReportTable>
          </TableWrap>

          <ActionsRow>
            <ReportActionBtn type="button" $primary onClick={() => handleCopyReport('seller')}>
              {copiedTab === 'seller' ? <Check size={16} /> : <Copy size={16} />}
              {copiedTab === 'seller' ? 'Copiado!' : 'Copiar Relatório Completo'}
            </ReportActionBtn>
            <ReportActionBtn
              type="button"
              onClick={() =>
                isAdmin ? setPrintModalType('seller') : handlePrintReport('seller', null)
              }
            >
              <Printer size={16} />
              Imprimir / Salvar PDF
            </ReportActionBtn>
            <ReportActionBtn type="button" onClick={handleExportCsv}>
              <Download size={16} />
              Exportar CSV (Excel)
            </ReportActionBtn>
          </ActionsRow>
        </PreviewBox>
      )}

      {actionNotice && <Notice role="status">{actionNotice}</Notice>}

      {isAdmin && printModalType && (
        <PrintImageModal
          isOpen
          reportType={printModalType}
          onClose={() => setPrintModalType(null)}
          onConfirm={(attachment) => {
            const targetType = printModalType;
            setPrintModalType(null);
            handlePrintReport(targetType, attachment);
          }}
        />
      )}
    </Card>
  );
};

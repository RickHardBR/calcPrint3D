import React, { useEffect, useMemo, useRef, useState } from 'react';
import styled, { ThemeProvider } from 'styled-components';
import { darkTheme, lightTheme } from './styles/theme';
import { GlobalStyle } from './styles/GlobalStyle';
import { printers, filamentBrands, filamentTypes } from './data/mockData';
import { distribuidorasData } from './data/distribuidoras';
import { Card, Title, InputGroup, Label, Input, Select, Row } from './components/shared';
import { ResultSummary } from './components/ResultSummary';
import { SalesReport } from './components/SalesReport';
import { FenixLogo } from './components/FenixLogo';
import { AuthScreen } from './components/AuthScreen';
import { FilamentManager } from './components/FilamentManager';
import { useAuth } from './contexts/useAuth';
import {
  checkFilamentStockAvailability,
  createUserFilament,
  deductFilamentStock,
  deleteUserFilament,
  fetchUserFilaments,
  restockFilament,
  updateUserFilament,
} from './utils/filamentsService';
import {
  createSavedOrder,
  deleteSavedOrder,
  fetchSavedOrders,
  updateSavedOrder,
} from './utils/ordersService';
import { calculateAdditionalItemsTotal } from './utils/additionalItems';
import {
  EMPTY_SELLER_PROFILE,
  loadSellerProfile,
  saveSellerProfile,
} from './utils/sellerProfile';
import { buildSaleEntry, getEntryClientKey } from './utils/salesReport';
import {
  Printer,
  Box,
  Clock,
  Zap,
  DollarSign,
  Sun,
  Moon,
  Pencil,
  Check,
  X,
  LogOut,
  ShieldCheck,
  Calculator,
  Package,
  AlertTriangle,
  Thermometer,
} from 'lucide-react';

const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

const THEME_STORAGE_KEY = 'fenix-calc-theme';
const SALES_LIST_STORAGE_KEY = 'fenix-calc-sales-list';

const getInitialThemeMode = () => {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
};

const getInitialSalesList = () => {
  try {
    const raw = localStorage.getItem(SALES_LIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const BgAnimation = styled.div`
  position: fixed;
  inset: 0;
  z-index: -1;
  opacity: ${({ theme }) => (theme.mode === 'dark' ? 0.08 : 0.05)};
  pointer-events: none;
  background:
    radial-gradient(circle at 20% 25%, ${({ theme }) => theme.colors.primary} 0%, transparent 45%),
    radial-gradient(circle at 80% 15%, ${({ theme }) => theme.colors.secondary} 0%, transparent 45%),
    radial-gradient(circle at 50% 85%, ${({ theme }) => theme.colors.blueLight} 0%, transparent 50%);
`;

const HeaderBar = styled.header`
  position: sticky;
  top: 0;
  z-index: 50;
  background: ${({ theme }) => theme.colors.headerBg};
  backdrop-filter: blur(16px);
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};

  &::before {
    content: '';
    display: block;
    height: 3px;
    background: ${({ theme }) => theme.gradients.flame};
  }
`;

const HeaderInner = styled.div`
  max-width: 940px;
  margin: 0 auto;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
`;

const HeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
`;

const UserChip = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 10px;
  background-color: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  font-size: 0.8rem;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.textLight};
  max-width: 220px;

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const AdminBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 6px;
  border-radius: 999px;
  background: ${({ theme }) => theme.gradients.button};
  color: ${({ theme }) => theme.colors.white};
  font-size: 0.68rem;
  font-weight: 800;
  text-transform: uppercase;
  flex-shrink: 0;
`;

const LoadingScreen = styled.div`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  color: ${({ theme }) => theme.colors.textLight};
  font-size: 0.95rem;
`;

const NavTabs = styled.nav`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 18px;
  flex-wrap: wrap;
`;

const NavTabBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 15px;
  border-radius: 10px;
  font-size: 0.88rem;
  font-weight: 700;
  cursor: pointer;
  border: 1px solid
    ${({ theme, $active }) => ($active ? 'transparent' : theme.colors.border)};
  background: ${({ theme, $active }) =>
    $active ? theme.gradients.button : theme.colors.card};
  color: ${({ theme, $active }) =>
    $active ? theme.colors.white : theme.colors.text};
  transition: transform 0.15s, border-color 0.15s;

  &:hover {
    transform: translateY(-1px);
    ${({ $active, theme }) => (!$active ? `border-color: ${theme.colors.primary};` : '')}
  }
`;

const StockInfoBox = styled.div`
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background-color: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  font-size: 0.82rem;
  color: ${({ theme }) => theme.colors.textLight};

  span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  strong {
    color: ${({ theme }) => theme.colors.text};
  }
`;

const StockAlertBanner = styled.div`
  margin-top: 10px;
  padding: 11px 14px;
  border-radius: 10px;
  background-color: rgba(239, 68, 68, 0.14);
  border: 1px solid #ef4444;
  color: ${({ theme }) => theme.colors.text};
  font-size: 0.84rem;
  display: flex;
  align-items: center;
  gap: 10px;

  svg {
    color: #ef4444;
    flex-shrink: 0;
  }
`;

const ThemeButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border-radius: 10px;
  background-color: ${({ theme }) => theme.colors.card};
  border: 1px solid ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.text};
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.2s, transform 0.15s;

  &:hover {
    border-color: ${({ theme }) => theme.colors.primary};
    transform: translateY(-1px);
  }
`;

const Container = styled.main`
  max-width: 940px;
  margin: 0 auto;
  padding: 24px 16px 36px;
`;

const Intro = styled.p`
  color: ${({ theme }) => theme.colors.textLight};
  font-size: 0.98rem;
  line-height: 1.55;
  margin-bottom: 24px;
  padding: 14px 18px;
  background-color: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-left: 4px solid ${({ theme }) => theme.colors.primary};
  border-radius: 12px;
`;

const EditModeBanner = styled.div`
  position: sticky;
  top: 76px;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 12px 16px;
  margin-bottom: 20px;
  border-radius: 12px;
  background-color: ${({ theme }) => theme.colors.surface};
  border: 1.5px solid ${({ theme }) => theme.colors.primary};
  box-shadow: ${({ theme }) => theme.shadow};
`;

const EditBannerInfo = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;

  svg {
    color: ${({ theme }) => theme.colors.primary};
    flex-shrink: 0;
    margin-top: 2px;
  }

  strong {
    display: block;
    font-size: 0.94rem;
    color: ${({ theme }) => theme.colors.text};
  }

  span {
    display: block;
    font-size: 0.8rem;
    color: ${({ theme }) => theme.colors.textLight};
    margin-top: 2px;
  }
`;

const EditBannerActions = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
`;

const SaveEditBannerBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: none;
  border-radius: 9px;
  background: ${({ theme }) => theme.gradients.success};
  color: #ffffff;
  font-size: 0.85rem;
  font-weight: 700;
  cursor: pointer;

  &:hover {
    filter: brightness(1.08);
  }
`;

const CancelEditBannerBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border-radius: 9px;
  background-color: ${({ theme }) => theme.colors.card};
  border: 1px solid ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.textLight};
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    border-color: ${({ theme }) => theme.colors.error};
    color: ${({ theme }) => theme.colors.error};
  }
`;

const Footer = styled.footer`
  text-align: center;
  padding-top: 24px;
  margin-top: 12px;
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.textLight};
  font-size: 0.85rem;
`;

const createEmptyAdditionalItem = (id) => ({
  id,
  description: '',
  quantity: '',
  unitPrice: '',
});

function App() {
  const {
    user,
    loading: authLoading,
    isAdmin,
    isRecoveryMode,
    clientFilamentMultiplier,
    isSupabaseConfigured,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updatePassword,
  } = useAuth();
  const [themeMode, setThemeMode] = useState(getInitialThemeMode);
  const [activePage, setActivePage] = useState('calculator');
  const [userFilaments, setUserFilaments] = useState([]);
  const [filamentsLoading, setFilamentsLoading] = useState(false);
  const [selectedStockFilamentId, setSelectedStockFilamentId] = useState('');
  const [savedOrders, setSavedOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);

  useEffect(() => {
    let active = true;
    const loadFilaments = async () => {
      if (!user?.id) {
        if (active) setUserFilaments([]);
        return;
      }
      setFilamentsLoading(true);
      const { data } = await fetchUserFilaments(user.id);
      if (!active) return;
      setUserFilaments(data || []);
      setFilamentsLoading(false);
    };
    const loadOrders = async () => {
      setOrdersLoading(true);
      const { data } = await fetchSavedOrders(user?.id);
      if (!active) return;
      setSavedOrders(data || []);
      setOrdersLoading(false);
    };
    loadFilaments();
    loadOrders();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const handleSaveOrder = async ({ clientName: orderClient, entries, notes, clientKey = null }) => {
    if (editingOrder) {
      const res = await updateSavedOrder({
        orderId: editingOrder.id,
        orderNumber: editingOrder.orderNumber,
        userId: user?.id,
        clientName: orderClient || editingOrder.clientName,
        entries,
        notes,
        existingOrders: savedOrders,
      });
      if (!res.error && res.data) {
        setSavedOrders((prev) =>
          prev.map((order) => (order.id === editingOrder.id ? res.data : order))
        );
        setSalesList([]);
        persistSalesList([]);
        setEditingOrder(null);
        setEditingSaleId(null);
        setPieceName('');
        setPieceQuantity('1');
      }
      return { ...res, isUpdate: true };
    }

    const res = await createSavedOrder({
      userId: user?.id,
      clientName: orderClient,
      entries,
      notes,
      existingOrders: savedOrders,
    });
    if (!res.error && res.data) {
      setSavedOrders((prev) => [res.data, ...prev]);
      if (clientKey) {
        setSalesList((prev) => {
          const next = prev.filter((item) => getEntryClientKey(item) !== clientKey);
          persistSalesList(next);
          return next;
        });
      } else {
        setSalesList([]);
        persistSalesList([]);
      }
      setEditingSaleId(null);
      setPieceName('');
      setPieceQuantity('1');
    }
    return { ...res, isUpdate: false };
  };

  const handleStartEditSavedOrder = (order) => {
    if (!order) return;
    const loadedEntries = Array.isArray(order.entries)
      ? order.entries.map((entry, idx) => ({
          ...entry,
          id: entry.id || `${order.id}-${idx}-${Date.now()}`,
        }))
      : [];
    setSalesList(loadedEntries);
    persistSalesList(loadedEntries);
    setClientName(order.clientName || '');
    setEditingSaleId(null);
    setEditingOrder({
      id: order.id,
      orderNumber: order.orderNumber,
      clientName: order.clientName || '',
    });
  };

  const handleCancelEditSavedOrder = () => {
    setEditingOrder(null);
    setEditingSaleId(null);
    setSalesList([]);
    persistSalesList([]);
    setPieceName('');
    setPieceQuantity('1');
  };

  const handleDeleteSavedOrder = async (orderId) => {
    const res = await deleteSavedOrder(orderId, user?.id);
    if (!res.error) {
      setSavedOrders((prev) => prev.filter((order) => order.id !== orderId));
      if (editingOrder?.id === orderId) {
        setEditingOrder(null);
        setSalesList([]);
        persistSalesList([]);
      }
    }
    return res;
  };

  const selectedStockFilament = useMemo(
    () => userFilaments.find((f) => f.id === selectedStockFilamentId) || null,
    [userFilaments, selectedStockFilamentId]
  );

  const handleSelectStockFilament = (filamentId) => {
    setSelectedStockFilamentId(filamentId);
    const found = userFilaments.find((f) => f.id === filamentId);
    if (found) {
      setFilamentPriceKg(found.price_per_kg ?? 110);
    }
  };

  const handleCreateFilament = async (form) => {
    const res = await createUserFilament(user?.id, form);
    if (!res.error && res.data) {
      setUserFilaments((prev) => [res.data, ...prev]);
    }
    return res;
  };

  const handleUpdateFilament = async (filamentId, form) => {
    const res = await updateUserFilament(filamentId, form);
    if (!res.error && res.data) {
      setUserFilaments((prev) =>
        prev.map((item) => (item.id === filamentId ? res.data : item))
      );
    }
    return res;
  };

  const handleDeleteFilament = async (filamentId) => {
    const res = await deleteUserFilament(filamentId);
    if (!res.error) {
      setUserFilaments((prev) => prev.filter((item) => item.id !== filamentId));
      if (selectedStockFilamentId === filamentId) {
        setSelectedStockFilamentId('');
      }
    }
    return res;
  };

  const handleRestockFilament = async (filament, addedGrams) => {
    const res = await restockFilament(filament, addedGrams);
    if (!res.error && res.data) {
      setUserFilaments((prev) =>
        prev.map((item) => (item.id === filament.id ? res.data : item))
      );
    }
    return res;
  };
  const [selectedPrinter, setSelectedPrinter] = useState(printers[0].id);
  const [powerW, setPowerW] = useState(printers[0].powerW);

  const [filamentBrand, setFilamentBrand] = useState(filamentBrands[0].id);
  const [filamentType, setFilamentType] = useState(filamentTypes[0].id);
  const [filamentPriceKg, setFilamentPriceKg] = useState(110);

  const [printWeightGrams, setPrintWeightGrams] = useState('');
  const [printTimeHours, setPrintTimeHours] = useState('');
  const [printTimeMinutes, setPrintTimeMinutes] = useState('');

  const [energyTariff, setEnergyTariff] = useState(1.15);
  const [machineDepreciationRate, setMachineDepreciationRate] = useState(1.50);

  const [profitMargin, setProfitMargin] = useState(100);
  const [failureRate, setFailureRate] = useState(5);

  const [selectedUF, setSelectedUF] = useState('');
  const [selectedDistribuidora, setSelectedDistribuidora] = useState('');

  const nextAdditionalId = useRef(2);
  const [additionalItems, setAdditionalItems] = useState(() => [
    createEmptyAdditionalItem(1),
  ]);
  const [salesList, setSalesList] = useState(getInitialSalesList);
  const [sellerProfile, setSellerProfile] = useState(loadSellerProfile);
  const [pieceName, setPieceName] = useState('');
  const [clientName, setClientName] = useState('');
  const [pieceQuantity, setPieceQuantity] = useState('1');
  const [editingSaleId, setEditingSaleId] = useState(null);

  const editingSaleItem = useMemo(
    () => salesList.find((item) => item.id === editingSaleId) || null,
    [salesList, editingSaleId]
  );

  const activeTheme = themeMode === 'light' ? lightTheme : darkTheme;

  const toggleTheme = () => {
    setThemeMode((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignora falha de armazenamento em ambientes restritos
      }
      return next;
    });
  };

  const distribuidoras = useMemo(() => {
    if (!selectedUF) return [];
    return distribuidorasData
      .filter((d) => d.uf === selectedUF)
      .sort((a, b) => a.nome.localeCompare(b.nome));
  }, [selectedUF]);

  const handleUFChange = (uf) => {
    setSelectedUF(uf);
    setSelectedDistribuidora('');
  };

  const handleDistribuidoraChange = (nome) => {
    setSelectedDistribuidora(nome);
    const dist = distribuidoras.find((d) => d.nome === nome);
    if (dist) {
      setEnergyTariff(dist.tarifaB1);
    }
  };

  const handlePrinterChange = (printerId) => {
    setSelectedPrinter(printerId);
    if (printerId !== 'custom') {
      const printer = printers.find((p) => p.id === printerId);
      if (printer) setPowerW(printer.powerW);
    }
  };

  const handleChangeAdditionalItem = (id, field, value) => {
    setAdditionalItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleAddAdditionalItem = () => {
    const newId = nextAdditionalId.current;
    nextAdditionalId.current += 1;
    setAdditionalItems((prev) => [...prev, createEmptyAdditionalItem(newId)]);
  };

  const handleRemoveAdditionalItem = (id) => {
    setAdditionalItems((prev) => {
      if (prev.length <= 1) {
        return [createEmptyAdditionalItem(prev[0]?.id ?? 1)];
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const persistSalesList = (nextList) => {
    try {
      localStorage.setItem(SALES_LIST_STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      // Ignora falha de armazenamento em ambientes restritos
    }
  };

  const handleAddSaleItem = async (entry) => {
    setSalesList((prev) => {
      const next = [...prev, entry];
      persistSalesList(next);
      return next;
    });

    if (selectedStockFilament) {
      const usedGrams =
        (Number(entry.printWeightGrams) || 0) * Math.max(1, Number(entry.quantity) || 1);
      if (usedGrams > 0) {
        const res = await deductFilamentStock(selectedStockFilament, usedGrams);
        if (!res.error && res.data) {
          setUserFilaments((prev) =>
            prev.map((item) => (item.id === selectedStockFilament.id ? res.data : item))
          );
        }
      }
    }
  };

  const handleRemoveSaleItem = (id) => {
    setSalesList((prev) => {
      const next = prev.filter((item) => item.id !== id);
      persistSalesList(next);
      return next;
    });
    if (editingSaleId === id) {
      setEditingSaleId(null);
      setPieceName('');
      setPieceQuantity('1');
    }
  };

  const handleClearSalesList = () => {
    setSalesList([]);
    persistSalesList([]);
    if (editingSaleId !== null) {
      setEditingSaleId(null);
      setPieceName('');
      setPieceQuantity('1');
    }
  };

  const handleRemoveClientSales = (clientKey) => {
    const editingBeingRemoved =
      editingSaleItem && getEntryClientKey(editingSaleItem) === clientKey;
    setSalesList((prev) => {
      const next = prev.filter((item) => getEntryClientKey(item) !== clientKey);
      persistSalesList(next);
      return next;
    });
    if (editingBeingRemoved) {
      setEditingSaleId(null);
      setPieceName('');
      setPieceQuantity('1');
    }
  };

  const handleChangeSellerProfile = (updates) => {
    setSellerProfile((prev) => {
      const next = { ...prev, ...updates };
      saveSellerProfile(next);
      return next;
    });
  };

  const handleResetSellerProfile = () => {
    const empty = { ...EMPTY_SELLER_PROFILE };
    setSellerProfile(empty);
    saveSellerProfile(empty);
  };

  const costs = useMemo(() => {
    const wGrams = parseFloat(printWeightGrams) || 0;
    const priceKg = parseFloat(filamentPriceKg) || 0;
    const tHours = parseFloat(printTimeHours) || 0;
    const tMins = parseFloat(printTimeMinutes) || 0;
    const pW = parseFloat(powerW) || 0;
    const eTariff = parseFloat(energyTariff) || 0;
    const mDepRate = parseFloat(machineDepreciationRate) || 0;
    const fRate = parseFloat(failureRate) || 0;
    const pMargin = parseFloat(profitMargin) || 0;

    const filamentCost = (wGrams / 1000) * priceKg;
    const totalTimeHours = tHours + tMins / 60;
    const energyCost = totalTimeHours * (pW / 1000) * eTariff;
    const machineCost = totalTimeHours * mDepRate;

    const totalProductionCost = filamentCost + energyCost + machineCost;
    const costWithFailure = totalProductionCost * (1 + fRate / 100);

    const baseSuggestedPrice = costWithFailure * (1 + pMargin / 100);
    const additionalItemsTotal = calculateAdditionalItemsTotal(additionalItems);
    const suggestedPrice = baseSuggestedPrice + additionalItemsTotal;
    const profitValue = baseSuggestedPrice - totalProductionCost;

    return {
      filamentCost,
      energyCost,
      machineCost,
      totalProductionCost,
      profitValue,
      baseSuggestedPrice,
      additionalItemsTotal,
      suggestedPrice,
    };
  }, [
    printWeightGrams,
    filamentPriceKg,
    printTimeHours,
    printTimeMinutes,
    powerW,
    energyTariff,
    machineDepreciationRate,
    failureRate,
    profitMargin,
    additionalItems,
  ]);

  const currentEntryData = useMemo(() => {
    const printerObj = printers.find((p) => p.id === selectedPrinter);
    const brandObj = filamentBrands.find((b) => b.id === filamentBrand);
    const typeObj = filamentTypes.find((t) => t.id === filamentType);

    return {
      printerId: selectedPrinter,
      printerName: printerObj?.name || 'Personalizada',
      powerW,
      filamentBrandId: filamentBrand,
      filamentBrandName: brandObj?.name || 'Outra',
      filamentTypeId: filamentType,
      filamentTypeName: typeObj?.name || 'PLA',
      filamentPriceKg,
      printWeightGrams,
      printTimeHours,
      printTimeMinutes,
      selectedUF,
      selectedDistribuidora,
      energyTariff,
      machineDepreciationRate,
      failureRate,
      profitMargin,
      additionalItems,
      costs,
    };
  }, [
    selectedPrinter,
    powerW,
    filamentBrand,
    filamentType,
    filamentPriceKg,
    printWeightGrams,
    printTimeHours,
    printTimeMinutes,
    selectedUF,
    selectedDistribuidora,
    energyTariff,
    machineDepreciationRate,
    failureRate,
    profitMargin,
    additionalItems,
    costs,
  ]);

  const handleStartEditSaleItem = (item) => {
    if (!item) return;

    const resolvedPrinterId =
      item.printerId || printers.find((p) => p.name === item.printerName)?.id || 'custom';
    const resolvedBrandId =
      item.filamentBrandId ||
      filamentBrands.find((b) => b.name === item.filamentBrandName)?.id ||
      filamentBrands[0].id;
    const resolvedTypeId =
      item.filamentTypeId ||
      filamentTypes.find((t) => t.name === item.filamentTypeName)?.id ||
      filamentTypes[0].id;

    setSelectedPrinter(resolvedPrinterId);
    setPowerW(item.powerW ?? '');
    setFilamentBrand(resolvedBrandId);
    setFilamentType(resolvedTypeId);
    setFilamentPriceKg(item.filamentPriceKg ?? 110);
    setPrintWeightGrams(item.printWeightGrams ? String(item.printWeightGrams) : '');
    setPrintTimeHours(item.printTimeHours ? String(item.printTimeHours) : '');
    setPrintTimeMinutes(item.printTimeMinutes ? String(item.printTimeMinutes) : '');
    setSelectedUF(item.selectedUF || '');
    setSelectedDistribuidora(item.selectedDistribuidora || '');
    setEnergyTariff(item.energyTariff ?? 1.15);
    setMachineDepreciationRate(item.machineDepreciationRate ?? 1.5);
    setFailureRate(item.failureRate ?? 5);
    setProfitMargin(item.profitMargin ?? 100);

    if (Array.isArray(item.additionalItems) && item.additionalItems.length > 0) {
      setAdditionalItems(
        item.additionalItems.map((ex) => {
          const id = nextAdditionalId.current;
          nextAdditionalId.current += 1;
          return {
            id,
            description: ex.description || '',
            quantity: ex.quantity ? String(ex.quantity) : '',
            unitPrice: ex.unitPrice ? String(ex.unitPrice) : '',
          };
        })
      );
    } else {
      const id = nextAdditionalId.current;
      nextAdditionalId.current += 1;
      setAdditionalItems([createEmptyAdditionalItem(id)]);
    }

    setPieceName(item.name || '');
    setClientName(item.clientName || '');
    setPieceQuantity(String(item.quantity || 1));
    setEditingSaleId(item.id);

    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSaveEditSaleItem = () => {
    if (editingSaleId === null) return null;
    const updatedEntry = buildSaleEntry({
      id: editingSaleId,
      name: pieceName,
      clientName,
      quantity: pieceQuantity,
      ...currentEntryData,
    });

    setSalesList((prev) => {
      const next = prev.map((item) => (item.id === editingSaleId ? updatedEntry : item));
      persistSalesList(next);
      return next;
    });
    setEditingSaleId(null);
    setPieceName('');
    setPieceQuantity('1');
    return updatedEntry;
  };

  const handleCancelEditSaleItem = () => {
    setEditingSaleId(null);
    setPieceName('');
    setPieceQuantity('1');
  };

  if (isSupabaseConfigured && authLoading) {
    return (
      <ThemeProvider theme={activeTheme}>
        <GlobalStyle />
        <LoadingScreen>
          <FenixLogo size={48} />
          <span>Verificando sua sessão...</span>
        </LoadingScreen>
      </ThemeProvider>
    );
  }

  if (isSupabaseConfigured && (!user || isRecoveryMode)) {
    return (
      <ThemeProvider theme={activeTheme}>
        <GlobalStyle />
        <BgAnimation aria-hidden="true" />
        <AuthScreen
          onSignIn={signIn}
          onSignUp={signUp}
          onResetPassword={resetPassword}
          onUpdatePassword={updatePassword}
          isRecoveryMode={isRecoveryMode}
        />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={activeTheme}>
      <GlobalStyle />
      <BgAnimation aria-hidden="true" />

      <HeaderBar>
        <HeaderInner>
          <FenixLogo size={42} />
          <HeaderActions>
            {user && (
              <UserChip title={user.email}>
                <span>{user.email}</span>
                {isAdmin && (
                  <AdminBadge>
                    <ShieldCheck size={11} />
                    Admin
                  </AdminBadge>
                )}
              </UserChip>
            )}
            <ThemeButton
              type="button"
              onClick={toggleTheme}
              aria-label={themeMode === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
              title={themeMode === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
            >
              {themeMode === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              {themeMode === 'dark' ? 'Claro' : 'Escuro'}
            </ThemeButton>
            {user && (
              <ThemeButton
                type="button"
                onClick={signOut}
                aria-label="Sair da conta"
                title="Sair da conta"
              >
                <LogOut size={16} />
                Sair
              </ThemeButton>
            )}
          </HeaderActions>
        </HeaderInner>
      </HeaderBar>

      <Container>
        <NavTabs aria-label="Navegação principal">
          <NavTabBtn
            type="button"
            $active={activePage === 'calculator'}
            onClick={() => setActivePage('calculator')}
          >
            <Calculator size={16} />
            Calculadora
          </NavTabBtn>
          <NavTabBtn
            type="button"
            $active={activePage === 'filaments'}
            onClick={() => setActivePage('filaments')}
          >
            <Package size={16} />
            Filamentos & Estoque ({userFilaments.length})
          </NavTabBtn>
        </NavTabs>

        {activePage === 'filaments' ? (
          <FilamentManager
            filaments={userFilaments}
            loading={filamentsLoading}
            onCreate={handleCreateFilament}
            onUpdate={handleUpdateFilament}
            onDelete={handleDeleteFilament}
            onRestock={handleRestockFilament}
          />
        ) : (
          <>
            <Intro>
              Precifique suas impressões 3D com precisão. Calcule o preço ideal de venda considerando
              filamento, consumo elétrico, desgaste, margem de lucro e itens adicionais.
            </Intro>

        {editingSaleItem && (
          <EditModeBanner role="region" aria-label="Modo de edição da peça">
            <EditBannerInfo>
              <Pencil size={18} />
              <div>
                <strong>
                  Editando peça: &ldquo;{editingSaleItem.name}&rdquo;
                  {editingSaleItem.clientName ? ` (${editingSaleItem.clientName})` : ''}
                </strong>
                <span>Altere qualquer campo abaixo e salve as alterações para atualizar a lista.</span>
              </div>
            </EditBannerInfo>
            <EditBannerActions>
              <SaveEditBannerBtn type="button" onClick={handleSaveEditSaleItem}>
                <Check size={16} />
                Salvar Alterações
              </SaveEditBannerBtn>
              <CancelEditBannerBtn type="button" onClick={handleCancelEditSaleItem}>
                <X size={16} />
                Cancelar
              </CancelEditBannerBtn>
            </EditBannerActions>
          </EditModeBanner>
        )}

        <Card>
          <Title><Printer size={20} /> Equipamento (Impressora 3D)</Title>
          <Row>
            <InputGroup>
              <Label>Modelo da Impressora</Label>
              <Select
                value={selectedPrinter}
                onChange={(e) => handlePrinterChange(e.target.value)}
              >
                {printers.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </Select>
            </InputGroup>
            <InputGroup>
              <Label>Consumo Médio (Watts)</Label>
              <Input
                type="number"
                value={powerW}
                onChange={(e) => setPowerW(e.target.value)}
                disabled={selectedPrinter !== 'custom'}
              />
            </InputGroup>
          </Row>
        </Card>

        <Card>
          <Title><Box size={20} /> Filamento e Material</Title>
          {userFilaments.length > 0 && (
            <Row style={{ marginBottom: 14 }}>
              <InputGroup>
                <Label>Filamento do Meu Estoque (baixa automática ao adicionar peça)</Label>
                <Select
                  value={selectedStockFilamentId}
                  onChange={(e) => handleSelectStockFilament(e.target.value)}
                >
                  <option value="">Usar configuração manual abaixo</option>
                  {userFilaments.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.brand || f.material_type}) — {(Number(f.stock_grams) || 0).toFixed(0)}g / {(Number(f.remaining_meters) || 0).toFixed(0)}m
                    </option>
                  ))}
                </Select>
              </InputGroup>
            </Row>
          )}
          <Row>
            <InputGroup>
              <Label>Marca</Label>
              <Select value={filamentBrand} onChange={(e) => setFilamentBrand(e.target.value)}>
                {filamentBrands.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </Select>
            </InputGroup>
            <InputGroup>
              <Label>Tipo</Label>
              <Select value={filamentType} onChange={(e) => setFilamentType(e.target.value)}>
                {filamentTypes.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </Select>
            </InputGroup>
            <InputGroup>
              <Label>Preço do Rolo (R$/kg)</Label>
              <Input
                type="number"
                value={filamentPriceKg}
                onChange={(e) => setFilamentPriceKg(e.target.value)}
              />
            </InputGroup>
          </Row>
          {selectedStockFilament && (() => {
            const reqGrams =
              (parseFloat(printWeightGrams) || 0) * Math.max(1, parseInt(pieceQuantity, 10) || 1);
            const stockCheck = checkFilamentStockAvailability(selectedStockFilament, reqGrams);
            return (
              <>
                <StockInfoBox>
                  <span>
                    <Thermometer size={14} />
                    Bico: <strong>{selectedStockFilament.temp_nozzle_min ?? '?'}–{selectedStockFilament.temp_nozzle_max ?? '?'}°C</strong> · Mesa: <strong>{selectedStockFilament.temp_bed ?? '?'}°C</strong>
                  </span>
                  <span>
                    Disponível: <strong>{stockCheck.availableGrams.toFixed(0)} g</strong> ({stockCheck.availableMeters.toFixed(1)} m)
                  </span>
                </StockInfoBox>
                {!stockCheck.hasEnough && (
                  <StockAlertBanner role="alert">
                    <AlertTriangle size={18} />
                    <div>
                      <strong>Filamento insuficiente em estoque!</strong> Esta impressão precisa de{' '}
                      <strong>{stockCheck.requiredGrams.toFixed(0)} g</strong> ({stockCheck.estimatedMeters.toFixed(1)} m), mas há apenas{' '}
                      <strong>{stockCheck.availableGrams.toFixed(0)} g</strong> disponíveis (faltam{' '}
                      <strong>{stockCheck.missingGrams.toFixed(0)} g</strong>).
                    </div>
                  </StockAlertBanner>
                )}
              </>
            );
          })()}
        </Card>

        <Card>
          <Title><Clock size={20} /> Dados do Fatiador</Title>
          <Row>
            <InputGroup>
              <Label>Peso Total da Peça com Suportes (g)</Label>
              <Input
                type="number"
                value={printWeightGrams}
                onChange={(e) => setPrintWeightGrams(e.target.value)}
                placeholder="Ex: 150"
              />
            </InputGroup>
            <InputGroup>
              <Label>Tempo (Horas)</Label>
              <Input
                type="number"
                value={printTimeHours}
                onChange={(e) => setPrintTimeHours(e.target.value)}
                placeholder="Ex: 5"
              />
            </InputGroup>
            <InputGroup>
              <Label>Tempo (Minutos)</Label>
              <Input
                type="number"
                value={printTimeMinutes}
                onChange={(e) => setPrintTimeMinutes(e.target.value)}
                placeholder="Ex: 30"
              />
            </InputGroup>
          </Row>
        </Card>

        <Card>
          <Title><Zap size={20} /> Energia e Custos Operacionais</Title>
          <Row>
            <InputGroup style={{ flex: 0.8 }}>
              <Label>Estado (UF)</Label>
              <Select value={selectedUF} onChange={(e) => handleUFChange(e.target.value)}>
                <option value="">UF...</option>
                {UFS.map((uf) => (
                  <option key={uf} value={uf}>{uf}</option>
                ))}
              </Select>
            </InputGroup>

            <InputGroup style={{ flex: 2 }}>
              <Label>Distribuidora</Label>
              <Select
                value={selectedDistribuidora}
                onChange={(e) => handleDistribuidoraChange(e.target.value)}
                disabled={!selectedUF || distribuidoras.length === 0}
              >
                <option value="">
                  {!selectedUF ? 'Selecione o UF primeiro' : 'Selecione a distribuidora...'}
                </option>
                {distribuidoras.map((d) => (
                  <option key={d.nome} value={d.nome}>{d.nome}</option>
                ))}
              </Select>
            </InputGroup>
          </Row>

          <Row>
            <InputGroup>
              <Label>Tarifa de Energia (R$/kWh)</Label>
              <Input
                type="number"
                step="0.01"
                value={energyTariff}
                onChange={(e) => setEnergyTariff(e.target.value)}
              />
            </InputGroup>
            <InputGroup>
              <Label>Depreciação/Desgaste da Máquina (R$/h)</Label>
              <Input
                type="number"
                step="0.1"
                value={machineDepreciationRate}
                onChange={(e) => setMachineDepreciationRate(e.target.value)}
              />
            </InputGroup>
          </Row>
        </Card>

        <Card>
          <Title><DollarSign size={20} /> Precificação e Riscos</Title>
          <Row>
            <InputGroup>
              <Label>Taxa de Falha/Risco (%)</Label>
              <Input
                type="number"
                value={failureRate}
                onChange={(e) => setFailureRate(e.target.value)}
              />
            </InputGroup>
            <InputGroup>
              <Label>Margem de Lucro Desejada (%)</Label>
              <Input
                type="number"
                value={profitMargin}
                onChange={(e) => setProfitMargin(e.target.value)}
              />
            </InputGroup>
          </Row>
        </Card>

        <ResultSummary
          costs={costs}
          additionalItems={additionalItems}
          onChangeAdditionalItem={handleChangeAdditionalItem}
          onAddAdditionalItem={handleAddAdditionalItem}
          onRemoveAdditionalItem={handleRemoveAdditionalItem}
        />

        <SalesReport
          currentEntryData={currentEntryData}
          salesList={salesList}
          onAddToList={handleAddSaleItem}
          onRemoveFromList={handleRemoveSaleItem}
          onRemoveClientFromList={handleRemoveClientSales}
          onClearList={handleClearSalesList}
          sellerProfile={sellerProfile}
          onChangeSellerProfile={handleChangeSellerProfile}
          onResetSellerProfile={handleResetSellerProfile}
          pieceName={pieceName}
          onPieceNameChange={setPieceName}
          clientName={clientName}
          onClientNameChange={setClientName}
          pieceQuantity={pieceQuantity}
          onPieceQuantityChange={setPieceQuantity}
          editingSaleId={editingSaleId}
          editingSaleItem={editingSaleItem}
          onStartEditItem={handleStartEditSaleItem}
          onSaveEditItem={handleSaveEditSaleItem}
          onCancelEditItem={handleCancelEditSaleItem}
          isAdmin={isAdmin}
          clientFilamentMultiplier={clientFilamentMultiplier}
          savedOrders={savedOrders}
          ordersLoading={ordersLoading}
          editingOrder={editingOrder}
          onSaveOrder={handleSaveOrder}
          onStartEditSavedOrder={handleStartEditSavedOrder}
          onCancelEditSavedOrder={handleCancelEditSavedOrder}
          onDeleteSavedOrder={handleDeleteSavedOrder}
        />
          </>
        )}

        <Footer>
          &copy; {new Date().getFullYear()} Fênix Calc - 3D · Desenvolvido por RickHardBR. Todos os direitos reservados.
        </Footer>
      </Container>
    </ThemeProvider>
  );
}

export default App;

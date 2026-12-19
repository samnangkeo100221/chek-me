'use client';

import React, { useState, useMemo, useRef } from 'react';
import { FoodItem, OrderItem, SaleReceipt } from '@/lib/types';
import { formatKHR, formatUSD, DEFAULT_TABLES, getTableCapacityMeta } from '@/lib/data';
import ConfirmDialog from './ConfirmDialog';
import {
  Plus,
  Minus,
  Trash2,
  Edit2,
  Check,
  ChevronRight,
  TrendingUp,
  Receipt,
  RotateCcw,
  Coins,
  QrCode,
  DollarSign,
  PlusCircle,
  X,
  CreditCard,
  ArrowRightLeft,
  ArrowRight,
  Delete,
  CheckCircle2,
  Users,
  Crown,
  ShoppingBag,
} from 'lucide-react';

interface POSViewProps {
  foodItems: FoodItem[];
  ordersByTable: Record<string, OrderItem[]>;
  tablesList?: string[];
  activeTable: string;
  onSelectTable: (table: string) => void;
  onAddTable?: (tableName: string) => void;
  onDeleteTable?: (tableName: string) => void;
  onUpdateTableOrder: (table: string, items: OrderItem[]) => void;
  onTransferTableOrder?: (sourceTable: string, targetTable: string) => void;
  onCompleteSale: (receipt: SaleReceipt) => void;
}

type PendingConfirmAction =
  | { type: 'add-table'; tableName: string; selectForTransfer?: boolean }
  | { type: 'delete-table'; tableName: string; itemCount: number }
  | { type: 'clear-table'; tableName: string; itemCount: number };

export default function POSView({
  foodItems,
  ordersByTable,
  tablesList: externalTablesList,
  activeTable,
  onSelectTable,
  onAddTable,
  onDeleteTable,
  onUpdateTableOrder,
  onTransferTableOrder,
  onCompleteSale,
}: POSViewProps) {
  // Available tables list (uses lifted state from page.tsx if supplied)
  const [localTablesList, setLocalTablesList] = useState<string[]>(DEFAULT_TABLES);
  const tablesList = externalTablesList && externalTablesList.length > 0 ? externalTablesList : localTablesList;
  const [newTableName, setNewTableName] = useState('');
  const [isAddingTable, setIsAddingTable] = useState(false);

  // Confirm dialog state (for add table, delete table, clear table)
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmAction | null>(null);

  // Transfer table state
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [targetTableForTransfer, setTargetTableForTransfer] = useState<string>('');
  const [newTransferTableName, setNewTransferTableName] = useState('');
  const [isCreatingTransferTable, setIsCreatingTransferTable] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Ensure activeTable is always valid
  const currentTable = tablesList.includes(activeTable)
    ? activeTable
    : tablesList[0] || 'តុ ១';

  // Catalog collapse state (collapses after selecting a dish, re-opens on category pick or after adding)
  const [isCatalogCollapsed, setIsCatalogCollapsed] = useState(false);

  // Filters (Category & Initial Letter)
  const [selectedCategory, setSelectedCategory] = useState<string>('ទាំងអស់');
  const [selectedInitialLetter, setSelectedInitialLetter] = useState<string>('');

  // Active Selected Food for the "កាតលក់"
  const [activeFood, setActiveFood] = useState<FoodItem | null>(null);
  const [activeQuantity, setActiveQuantity] = useState<number>(1);
  const [isFreshQty, setIsFreshQty] = useState<boolean>(true);
  const [activeSellingPrice, setActiveSellingPrice] = useState<number>(0);
  const [activeNote, setActiveNote] = useState<string>('');

  // Checkout modal
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [cashReceived, setCashReceived] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'khqr' | 'card'>('cash');

  const salesCardRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  // Current order items for the active table
  const currentTableOrders: OrderItem[] = useMemo(() => {
    return ordersByTable[currentTable] || [];
  }, [ordersByTable, currentTable]);

  // Overall table statistics
  const overallStats = useMemo(() => {
    let occupied = 0;
    let totalUnpaid = 0;
    tablesList.forEach((tbl) => {
      const items = ordersByTable[tbl] || [];
      if (items.length > 0) {
        occupied++;
        totalUnpaid += items.reduce((acc, it) => acc + it.sellingPrice * it.quantity, 0);
      }
    });
    return { occupied, totalUnpaid };
  }, [tablesList, ordersByTable]);

  // Available Categories
  const categories = useMemo(() => {
    const cats = ['ទាំងអស់'];
    const unique = Array.from(new Set(foodItems.map((f) => f.category)));
    return [...cats, ...unique];
  }, [foodItems]);

  // Filter available initial letters based on the selected Category!
  // "ប្រភេទ ច្រោះយកអក្សរដំបូង"
  const availableInitialLetters = useMemo(() => {
    const relevantItems =
      selectedCategory === 'ទាំងអស់'
        ? foodItems
        : foodItems.filter((f) => f.category === selectedCategory);

    const letterSet = new Set<string>();
    relevantItems.forEach((item) => {
      if (item.initialLetter) {
        letterSet.add(item.initialLetter.trim());
      } else if (item.name) {
        letterSet.add(item.name.trim().charAt(0));
      }
    });

    return Array.from(letterSet).filter(Boolean).sort();
  }, [foodItems, selectedCategory]);

  // Filter and Sort dishes (ស្រង់តាមអក្សរដំបូង មុននិងអក្សរក្នុងឈ្មោះបន្ទាប់)
  const filteredDishes = useMemo(() => {
    let result = [...foodItems];

    if (selectedCategory !== 'ទាំងអស់') {
      result = result.filter((item) => item.category === selectedCategory);
    }

    if (selectedInitialLetter) {
      const matchStarts: FoodItem[] = [];
      const matchContains: FoodItem[] = [];

      result.forEach((item) => {
        const firstChar = item.initialLetter || item.name.charAt(0);
        if (firstChar === selectedInitialLetter || item.name.startsWith(selectedInitialLetter)) {
          matchStarts.push(item);
        } else if (item.name.includes(selectedInitialLetter)) {
          matchContains.push(item);
        }
      });

      result = [...matchStarts, ...matchContains];
    }

    return result;
  }, [foodItems, selectedCategory, selectedInitialLetter]);

  // Handle dish selection:
  // "ក្រោយចុចរើសម្ហូបរួចលាក់បញ្ជីម្ហូប" -> auto collapse catalog!
  const handleSelectDish = (food: FoodItem) => {
    setActiveFood(food);
    const existing = currentTableOrders.find((it) => it.itemId === food.id);
    if (existing) {
      setActiveQuantity(existing.quantity);
      setActiveSellingPrice(existing.sellingPrice);
      setActiveNote(existing.note || '');
    } else {
      setActiveQuantity(1);
      setActiveSellingPrice(food.sellingPrice);
      setActiveNote('');
    }
    setIsFreshQty(true);

    // ក្រោយចុចរើសម្ហូបរួចលាក់បញ្ជីម្ហូប
    setIsCatalogCollapsed(true);

    setTimeout(() => {
      salesCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 50);
  };

  // Numeric keypad handler for quantity buttons (0-9)
  const handleQuantityDigit = (digit: number) => {
    if (isFreshQty) {
      if (digit === 0) {
        setActiveQuantity(10);
      } else {
        setActiveQuantity(digit);
      }
      setIsFreshQty(false);
      return;
    }
    setActiveQuantity((prev) => {
      const nextStr = `${prev}${digit}`.slice(0, 4);
      const parsed = parseInt(nextStr, 10);
      return isNaN(parsed) || parsed <= 0 ? 1 : parsed;
    });
  };

  const handleQuantityBackspace = () => {
    setActiveQuantity((prev) => {
      const s = String(prev);
      if (s.length <= 1) {
        setIsFreshQty(true);
        return 1;
      }
      const next = parseInt(s.slice(0, -1), 10);
      return isNaN(next) || next <= 0 ? 1 : next;
    });
  };

  // Add / Update item in the current table's order (supports custom edited sellingPrice)
  const handleSaveActiveToBill = () => {
    if (!activeFood || activeQuantity <= 0) return;

    const effectiveSellingPrice = Math.max(0, Number(activeSellingPrice) || 0);
    const existingIndex = currentTableOrders.findIndex((it) => it.itemId === activeFood.id);
    let updated: OrderItem[];

    if (existingIndex >= 0) {
      updated = [...currentTableOrders];
      updated[existingIndex] = {
        ...updated[existingIndex],
        quantity: activeQuantity,
        sellingPrice: effectiveSellingPrice,
        note: activeNote.trim() || undefined,
      };
    } else {
      const newItem: OrderItem = {
        itemId: activeFood.id,
        name: activeFood.name,
        category: activeFood.category,
        initialLetter: activeFood.initialLetter,
        image: activeFood.image,
        costPrice: activeFood.costPrice,
        sellingPrice: effectiveSellingPrice,
        quantity: activeQuantity,
        note: activeNote.trim() || undefined,
      };
      updated = [...currentTableOrders, newItem];
    }

    onUpdateTableOrder(currentTable, updated);
    // After adding, clear active food and re-show the 3 columns for picking next item
    setActiveFood(null);
    setIsFreshQty(true);
    setIsCatalogCollapsed(false);
  };

  // Remove active item from bill
  const handleRemoveActiveFromBill = () => {
    if (!activeFood) return;
    const updated = currentTableOrders.filter((it) => it.itemId !== activeFood.id);
    onUpdateTableOrder(currentTable, updated);
    setActiveFood(null);
    setActiveQuantity(1);
    setActiveNote('');
    setIsCatalogCollapsed(false);
  };

  // Delete item directly from the Sales Bill table
  const handleDeleteBillItem = (itemId: string) => {
    const updated = currentTableOrders.filter((it) => it.itemId !== itemId);
    onUpdateTableOrder(currentTable, updated);
    if (activeFood?.id === itemId) {
      setActiveFood(null);
      setIsCatalogCollapsed(false);
    }
  };

  // Edit item from Sales Bill: loads into active sales card
  const handleEditBillItem = (item: OrderItem) => {
    const foundFood = foodItems.find((f) => f.id === item.itemId) || {
      id: item.itemId,
      name: item.name,
      category: item.category,
      initialLetter: item.initialLetter,
      image: item.image,
      costPrice: item.costPrice,
      sellingPrice: item.sellingPrice,
      createdAt: 0,
    };
    setActiveFood(foundFood);
    setActiveQuantity(item.quantity);
    setActiveSellingPrice(item.sellingPrice);
    setIsFreshQty(true);
    setActiveNote(item.note || '');
    setIsCatalogCollapsed(true);

    salesCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  // Clear empty or finished table order directly so status returns to idle (ទំនេរ)
  const handleClearTableToIdle = (targetTable: string = currentTable) => {
    const items = ordersByTable[targetTable] || [];
    if (items.length === 0) {
      // Already idle — still reset local UI state cleanly and notify
      onUpdateTableOrder(targetTable, []);
      if (targetTable === currentTable) {
        setActiveFood(null);
        setIsFreshQty(true);
        setIsCatalogCollapsed(false);
      }
      showToast(`តុ "${targetTable}" ស្ថិតក្នុងស្ថានភាពទំនេរ (Idle) រួចរាល់ហើយ!`);
      return;
    }

    setPendingConfirm({
      type: 'clear-table',
      tableName: targetTable,
      itemCount: items.length,
    });
  };

  // Request adding a new table tab (ALWAYS goes through confirmation dialog)
  const handleAddTableSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableName.trim()) return;
    const formatted = newTableName.trim().startsWith('តុ')
      ? newTableName.trim()
      : `តុ ${newTableName.trim()}`;

    if (tablesList.includes(formatted)) {
      showToast(`តុ "${formatted}" មានរួចហើយ!`);
      onSelectTable(formatted);
      setNewTableName('');
      setIsAddingTable(false);
      return;
    }

    setPendingConfirm({
      type: 'add-table',
      tableName: formatted,
      selectForTransfer: false,
    });
  };

  // Request deleting a table (ALWAYS goes through confirmation dialog)
  const handleRequestDeleteTable = (tableName: string) => {
    if (tablesList.length <= 1) {
      showToast('មិនអាចលុបតុចុងក្រោយបានទេ!');
      return;
    }
    const items = ordersByTable[tableName] || [];
    setPendingConfirm({
      type: 'delete-table',
      tableName,
      itemCount: items.length,
    });
  };

  // Execute confirmed dialog action
  const handleExecuteConfirm = () => {
    if (!pendingConfirm) return;

    if (pendingConfirm.type === 'add-table') {
      const formatted = pendingConfirm.tableName;
      if (onAddTable) {
        onAddTable(formatted);
      } else {
        setLocalTablesList((prev) => (prev.includes(formatted) ? prev : [...prev, formatted]));
      }

      if (pendingConfirm.selectForTransfer) {
        setTargetTableForTransfer(formatted);
        setNewTransferTableName('');
        setIsCreatingTransferTable(false);
      } else {
        setNewTableName('');
        setIsAddingTable(false);
        onSelectTable(formatted);
      }
      showToast(`បានបន្ថែម "${formatted}" ដោយជោគជ័យ!`);
    } else if (pendingConfirm.type === 'delete-table') {
      const tbl = pendingConfirm.tableName;
      if (onDeleteTable) {
        onDeleteTable(tbl);
      } else {
        setLocalTablesList((prev) => {
          const next = prev.filter((t) => t !== tbl);
          if (currentTable === tbl && next.length > 0) {
            onSelectTable(next[0]);
          }
          return next;
        });
        onUpdateTableOrder(tbl, []);
      }
      if (tbl === currentTable) {
        setActiveFood(null);
        setIsFreshQty(true);
        setIsCatalogCollapsed(false);
      }
      showToast(`បានលុប "${tbl}" ចេញពីបញ្ជីដោយជោគជ័យ!`);
    } else if (pendingConfirm.type === 'clear-table') {
      const tbl = pendingConfirm.tableName;
      onUpdateTableOrder(tbl, []);
      if (tbl === currentTable) {
        setActiveFood(null);
        setIsFreshQty(true);
        setIsCatalogCollapsed(false);
      }
      showToast(`បានសំអាត "${tbl}" ត្រឡប់ទៅស្ថានភាពទំនេរ (Idle) រួចរាល់!`);
    }

    setPendingConfirm(null);
  };

  // Open transfer modal with intelligent target selection
  const handleOpenTransferModal = () => {
    if (currentTableOrders.length === 0) return;
    const otherTables = tablesList.filter((tbl) => tbl !== currentTable);
    const emptyTable = otherTables.find((tbl) => !ordersByTable[tbl] || ordersByTable[tbl].length === 0);
    setTargetTableForTransfer(emptyTable || otherTables[0] || '');
    setIsCreatingTransferTable(false);
    setNewTransferTableName('');
    setIsTransferModalOpen(true);
  };

  // Confirm transfer of all items from active table to target table
  const handleConfirmTransfer = () => {
    if (!targetTableForTransfer || targetTableForTransfer === currentTable) return;
    if (currentTableOrders.length === 0) return;

    const fromTable = currentTable;
    const toTable = targetTableForTransfer;

    if (onTransferTableOrder) {
      onTransferTableOrder(fromTable, toTable);
    } else {
      const targetExisting = ordersByTable[toTable] || [];
      const merged: OrderItem[] = [...targetExisting];
      currentTableOrders.forEach((sItem) => {
        const idx = merged.findIndex(
          (t) => t.itemId === sItem.itemId && (t.note || '') === (sItem.note || '')
        );
        if (idx >= 0) {
          merged[idx] = {
            ...merged[idx],
            quantity: merged[idx].quantity + sItem.quantity,
          };
        } else {
          merged.push({ ...sItem });
        }
      });
      onUpdateTableOrder(fromTable, []);
      onUpdateTableOrder(toTable, merged);
      onSelectTable(toTable);
    }

    setIsTransferModalOpen(false);
    setActiveFood(null);
    setIsCatalogCollapsed(false);
    setTargetTableForTransfer('');

    showToast(`បានផ្ទេរមុខម្ហូបទាំងអស់ពី "${fromTable}" ទៅកាន់ "${toTable}" ដោយជោគជ័យ!`);
  };

  // Request adding new table from Transfer modal (ALWAYS goes through confirmation dialog)
  const handleCreateAndSelectTransferTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTransferTableName.trim()) return;
    const formatted = newTransferTableName.trim().startsWith('តុ')
      ? newTransferTableName.trim()
      : `តុ ${newTransferTableName.trim()}`;

    if (tablesList.includes(formatted)) {
      setTargetTableForTransfer(formatted);
      setNewTransferTableName('');
      setIsCreatingTransferTable(false);
      return;
    }

    setPendingConfirm({
      type: 'add-table',
      tableName: formatted,
      selectForTransfer: true,
    });
  };

  // Bill Totals for active table
  const totalAmount = useMemo(
    () => currentTableOrders.reduce((acc, it) => acc + it.sellingPrice * it.quantity, 0),
    [currentTableOrders]
  );

  const totalCost = useMemo(
    () => currentTableOrders.reduce((acc, it) => acc + it.costPrice * it.quantity, 0),
    [currentTableOrders]
  );

  const totalProfit = useMemo(() => totalAmount - totalCost, [totalAmount, totalCost]);

  // Active item calculations (uses editable activeSellingPrice!)
  const activeSubtotal = activeFood ? activeSellingPrice * activeQuantity : 0;
  const activeProfit = activeFood
    ? (activeSellingPrice - activeFood.costPrice) * activeQuantity
    : 0;
  const activeMarginPercent =
    activeFood && activeSellingPrice > 0
      ? Math.round(((activeSellingPrice - activeFood.costPrice) / activeSellingPrice) * 100)
      : 0;
  const isPriceModified = activeFood ? activeSellingPrice !== activeFood.sellingPrice : false;
  const isActiveAlreadyInBill = activeFood
    ? currentTableOrders.some((it) => it.itemId === activeFood.id)
    : false;

  // Checkout submission
  const handleOpenCheckout = () => {
    if (currentTableOrders.length === 0) return;
    setCashReceived(totalAmount);
    setIsCheckoutModalOpen(true);
  };

  const handleConfirmCheckout = () => {
    if (currentTableOrders.length === 0) return;

    const receipt: SaleReceipt = {
      id: 'rec-' + Date.now(),
      invoiceNo: `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(
        100 + Math.random() * 900
      )}`,
      timestamp: Date.now(),
      tableNo: currentTable,
      items: [...currentTableOrders],
      totalAmount,
      totalCost,
      totalProfit,
      cashReceived: paymentMethod === 'cash' ? Math.max(cashReceived, totalAmount) : totalAmount,
      changeAmount: paymentMethod === 'cash' ? Math.max(0, cashReceived - totalAmount) : 0,
      paymentMethod,
    };

    onCompleteSale(receipt);
    setIsCheckoutModalOpen(false);
    onUpdateTableOrder(currentTable, []);
    setActiveFood(null);
    setIsCatalogCollapsed(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 py-3 space-y-3">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className="border rounded-2xl px-4 py-2.5 flex items-center justify-between text-xs shadow-lg animate-in fade-in duration-200"
          style={{
            backgroundColor: 'var(--t-emerald-soft)',
            borderColor: 'var(--t-emerald-border)',
            color: 'var(--t-emerald-text)',
          }}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="font-semibold">{toastMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="p-1 rounded-lg hover:opacity-80 transition-opacity"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. HORIZONTAL TABLE TABS (តុ១, តុ២, តុ៣,...)               */}
      {/* ========================================================= */}
      <div className="bg-neutral-850 border border-neutral-800 rounded-2xl p-2.5 shadow-sm space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs px-1">
          <div className="flex items-center gap-2">
            <span className="font-bold text-neutral-200">Tab តុ:</span>
            <span className="text-[11px] text-amber-400 font-medium">
              កំពុងលក់ {overallStats.occupied} តុ · សរុប {formatKHR(overallStats.totalUnpaid)}
            </span>
          </div>

          <div className="flex items-center flex-wrap gap-1.5">
            {currentTableOrders.length > 0 && (
              <button
                type="button"
                onClick={handleOpenTransferModal}
                className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-semibold flex items-center gap-1 transition-colors"
                title={`ផ្ទេរមុខម្ហូបទាំងអស់ពី ${currentTable} ទៅតុផ្សេង (រើទៅតុធំជាង)`}
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>ផ្ទេរ {currentTable}</span>
              </button>
            )}

            {/* Direct Clear / Reset Table to Idle */}
            <button
              type="button"
              onClick={() => handleClearTableToIdle(currentTable)}
              className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700 text-xs font-semibold flex items-center gap-1 transition-colors"
              title={`សំអាត "${currentTable}" ឱ្យត្រឡប់ទៅស្ថានភាពទំនេរ (Idle)`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>សំអាតតុ</span>
            </button>

            {/* Delete Active Table */}
            {tablesList.length > 1 && (
              <button
                type="button"
                onClick={() => handleRequestDeleteTable(currentTable)}
                className="px-2.5 py-1 rounded-lg border border-red-500/40 text-red-400 hover:bg-red-500/10 text-xs font-semibold flex items-center gap-1 transition-colors"
                title={`លុប "${currentTable}"`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>លុបតុ</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsAddingTable(!isAddingTable)}
              className="px-2.5 py-1 rounded-lg theme-cta font-bold text-xs flex items-center gap-1 transition-all"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>បន្ថែមតុ</span>
            </button>
          </div>
        </div>

        {/* Tab Strip with smooth horizontal scroll (extra padding prevents hover-zoom clipping) */}
        <div className="flex items-center gap-2 overflow-x-auto py-2 px-1 scrollbar-thin">
          {tablesList.map((tbl) => {
            const items = ordersByTable[tbl] || [];
            const isOccupied = items.length > 0;
            const isSelected = tbl === currentTable;
            const tableTotal = items.reduce((acc, it) => acc + it.sellingPrice * it.quantity, 0);
            const cap = getTableCapacityMeta(tbl);

            const CapacityIcon =
              cap.kind === 'vip'
                ? Crown
                : cap.kind === 'takeaway'
                ? ShoppingBag
                : Users;

            return (
              <div
                key={tbl}
                className={`theme-card table-card-interactive group relative flex items-center rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border ${
                  isSelected
                    ? 'bg-amber-500 text-neutral-950 border-amber-400 shadow-md shadow-amber-500/25 ring-2 ring-amber-400/40'
                    : isOccupied
                    ? 'bg-amber-950/40 text-amber-300 border-amber-500/50 hover:bg-amber-900/40'
                    : 'bg-neutral-900 text-neutral-300 border-neutral-700/80 hover:bg-neutral-800 hover:text-neutral-100'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectTable(tbl);
                    setActiveFood(null);
                    setIsFreshQty(true);
                    setIsCatalogCollapsed(false);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2 text-left"
                >
                  {/* Visual Capacity Icon Badge */}
                  <span
                    className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border transition-transform duration-200 group-hover:scale-110"
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'rgba(0,0,0,0.16)',
                            borderColor: 'rgba(0,0,0,0.14)',
                            color: 'var(--t-accent-on-solid)',
                          }
                        : isOccupied
                        ? {
                            backgroundColor: 'var(--t-accent-soft)',
                            borderColor: 'var(--t-accent-soft-border)',
                            color: 'var(--t-accent)',
                          }
                        : {
                            backgroundColor: 'var(--t-emerald-soft)',
                            borderColor: 'var(--t-emerald-border)',
                            color: 'var(--t-emerald-text)',
                          }
                    }
                    title={`ចំណុះ: ${cap.labelKm}`}
                  >
                    <CapacityIcon className="w-3.5 h-3.5" />
                  </span>

                  {/* Table Name + Status & Seat Capacity Row */}
                  <div className="flex flex-col items-start gap-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold leading-none">{tbl}</span>
                      <span
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9px] font-bold leading-none border"
                        style={
                          isSelected
                            ? {
                                backgroundColor: 'rgba(0,0,0,0.14)',
                                borderColor: 'rgba(0,0,0,0.1)',
                                color: 'var(--t-accent-on-solid)',
                              }
                            : cap.kind === 'vip'
                            ? {
                                backgroundColor: 'var(--t-amber-soft)',
                                borderColor: 'var(--t-amber-border)',
                                color: 'var(--t-amber-text)',
                              }
                            : {
                                backgroundColor: 'var(--t-surface-elevated)',
                                borderColor: 'var(--t-border-strong)',
                                color: 'var(--t-text-muted)',
                              }
                        }
                      >
                        {cap.labelKm}
                      </span>
                    </div>

                    {isOccupied ? (
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-1.5 h-1.5 rounded-full animate-pulse"
                          style={{
                            backgroundColor: isSelected ? 'var(--t-accent-on-solid)' : 'var(--t-amber)',
                          }}
                        />
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded-md font-bold tabular-nums leading-tight ${
                            isSelected
                              ? 'bg-neutral-950 text-amber-400'
                              : 'bg-amber-500 text-neutral-950'
                          }`}
                        >
                          {items.length} មុខ · {formatKHR(tableTotal)}
                        </span>
                      </div>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-medium leading-tight ${
                          isSelected ? 'text-neutral-900/80' : 'text-emerald-500'
                        }`}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{
                            backgroundColor: isSelected ? 'currentColor' : 'var(--t-emerald)',
                          }}
                        />
                        ទំនេរ
                      </span>
                    )}
                  </div>
                </button>

                {tablesList.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRequestDeleteTable(tbl);
                    }}
                    className={`pr-2 pl-0.5 py-2 opacity-60 hover:opacity-100 transition-opacity ${
                      isSelected ? 'text-neutral-950' : 'text-red-400'
                    }`}
                    title={`លុប ${tbl}`}
                    aria-label={`លុប ${tbl}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Add Table inline form (submits to confirmation dialog) */}
        {isAddingTable && (
          <form
            onSubmit={handleAddTableSubmit}
            className="flex items-center gap-2 p-2 bg-neutral-900 rounded-xl border border-amber-500/40"
          >
            <input
              type="text"
              required
              autoFocus
              value={newTableName}
              onChange={(e) => setNewTableName(e.target.value)}
              placeholder="វាយបញ្ចូលឈ្មោះតុ (ឧ. តុ ១១, តុ សួនច្បារ)..."
              className="flex-1 bg-neutral-850 border border-neutral-700 rounded-lg px-3 py-1.5 text-xs text-neutral-100 focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold text-xs rounded-lg transition-colors whitespace-nowrap"
            >
              បង្កើតតុ
            </button>
            <button
              type="button"
              onClick={() => setIsAddingTable(false)}
              className="p-1 text-neutral-400 hover:text-neutral-200 text-xs"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>

      {/* ========================================================= */}
      {/* 2. CATEGORY & INITIAL LETTER QUICK FILTERS                */}
      {/* (Clean horizontal toolbar without redundant table pill    */}
      {/*  or search box)                                          */}
      {/* ========================================================= */}
      <div className="bg-neutral-850 border border-neutral-800 rounded-2xl p-2.5 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
        {/* Categories */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-thin">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                setSelectedInitialLetter('');
                setIsCatalogCollapsed(false);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat
                  ? 'bg-amber-500 text-neutral-950 font-bold shadow-sm'
                  : 'bg-neutral-900 text-neutral-400 hover:text-neutral-200 border border-neutral-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Initial Letter quick filter */}
        {availableInitialLetters.length > 0 && (
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 shrink-0">
            <span className="text-[10px] text-neutral-500 mr-1">អក្សរ:</span>
            <button
              type="button"
              onClick={() => {
                setSelectedInitialLetter('');
                setIsCatalogCollapsed(false);
              }}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                selectedInitialLetter === ''
                  ? 'bg-neutral-200 text-neutral-900 font-bold'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              ទាំងអស់
            </button>
            {availableInitialLetters.map((letter) => (
              <button
                key={letter}
                type="button"
                onClick={() => {
                  setSelectedInitialLetter(selectedInitialLetter === letter ? '' : letter);
                  setIsCatalogCollapsed(false);
                }}
                className={`w-6 h-6 flex items-center justify-center rounded text-xs font-bold transition-all ${
                  selectedInitialLetter === letter
                    ? 'bg-amber-500 text-neutral-950 shadow-sm'
                    : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800 border border-neutral-800'
                }`}
              >
                {letter}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* 3. MAIN WORKSPACE (HORIZONTAL LAYOUT)                     */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        {/* ======================================================= */}
        {/* LEFT SECTION: FOOD CATALOG IN 3 VERTICAL COLUMNS        */}
        {/* "បញ្ជីម្ហូប រៀបជាបីជួរឈរ"                               */}
        {/* ======================================================= */}
        {!isCatalogCollapsed && (
          <div className="lg:col-span-7 xl:col-span-7 space-y-2">
            {filteredDishes.length === 0 ? (
              <div className="bg-neutral-850 border border-neutral-800 rounded-2xl p-8 text-center text-xs text-neutral-400 space-y-2">
                <p>មិនមានមុខម្ហូបត្រូវនឹងប្រភេទនេះទេ។</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('ទាំងអស់');
                    setSelectedInitialLetter('');
                  }}
                  className="px-3 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs rounded-lg transition-colors"
                >
                  កំណត់តម្រងឡើងវិញ
                </button>
              </div>
            ) : (
              /* ៣ ជួរឈរ (3 VERTICAL COLUMNS GRID) */
              <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                {filteredDishes.map((food) => {
                  const isSelected = activeFood?.id === food.id;
                  const inBill = currentTableOrders.find((it) => it.itemId === food.id);

                  return (
                    <div
                      key={food.id}
                      onClick={() => handleSelectDish(food)}
                      className={`group relative bg-neutral-850 border rounded-xl overflow-hidden cursor-pointer transition-all duration-150 hover:-translate-y-0.5 flex flex-col justify-between ${
                        isSelected
                          ? 'border-amber-500 ring-2 ring-amber-500/30 bg-neutral-800'
                          : 'border-neutral-800 hover:border-neutral-700'
                      }`}
                    >
                      {/* Image Box */}
                      <div className="relative aspect-4/3 w-full bg-neutral-900 overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={food.image}
                          alt={food.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        {/* Initial Letter Badge */}
                        <div className="absolute top-1.5 left-1.5 w-5 h-5 rounded bg-neutral-950/85 text-amber-400 text-[10px] font-bold flex items-center justify-center border border-neutral-700">
                          {food.initialLetter || food.name.charAt(0)}
                        </div>

                        {/* In-Bill count badge */}
                        {inBill && (
                          <div className="absolute top-1.5 right-1.5 px-1.5 py-0.2 rounded-full bg-amber-500 text-neutral-950 text-[10px] font-bold shadow-md">
                            x{inBill.quantity}
                          </div>
                        )}
                      </div>

                      {/* Content */}
                      <div className="p-2 space-y-0.5">
                        <h4 className="text-xs font-semibold text-neutral-100 line-clamp-1 group-hover:text-amber-400 transition-colors">
                          {food.name}
                        </h4>
                        <div className="flex items-baseline justify-between pt-0.5">
                          <span className="text-xs font-bold text-amber-400 tabular-nums">
                            {formatKHR(food.sellingPrice)}
                          </span>
                          <span className="text-[10px] text-neutral-500 tabular-nums">
                            {formatUSD(food.sellingPrice)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ======================================================= */}
        {/* RIGHT (OR EXPANDED) SECTION: SALES CARD & SALES BILL    */}
        {/* ======================================================= */}
        <div
          className={`${
            isCatalogCollapsed ? 'lg:col-span-12' : 'lg:col-span-5 xl:col-span-5'
          } space-y-3`}
        >
          {/* 1. កាតលក់ (Ultra-Compact Active Sales Card with Add-to-Table inside Numpad) */}
          <div
            ref={salesCardRef}
            className={`border rounded-2xl p-2.5 shadow-md transition-all ${
              activeFood
                ? 'bg-neutral-850 border-amber-500/60 ring-1 ring-amber-500/20'
                : 'bg-neutral-850/60 border-neutral-800'
            }`}
          >
            {activeFood ? (
              <div className="space-y-2">
                {/* Row 1: Combined Header + Dish Info + Table Badge + Delete + Close */}
                <div className="flex items-center gap-2 pb-1.5 border-b border-neutral-800">
                  <div className="w-9 h-9 rounded-lg bg-neutral-900 overflow-hidden shrink-0 border border-neutral-700">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeFood.image}
                      alt={activeFood.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-xs sm:text-sm font-bold text-neutral-100 truncate leading-tight">
                        {activeFood.name}
                      </h4>
                      <span
                        className="text-[10px] px-1.5 py-0.5 rounded-md font-bold border shrink-0 leading-none"
                        style={{
                          backgroundColor: 'var(--t-accent-soft)',
                          borderColor: 'var(--t-accent-soft-border)',
                          color: 'var(--t-accent)',
                        }}
                      >
                        {currentTable}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-400 leading-tight mt-0.5">
                      <span className="truncate">{activeFood.category}</span>
                      <span>·</span>
                      <span className="font-bold text-amber-400 tabular-nums">
                        {formatKHR(activeFood.sellingPrice)}
                      </span>
                      <span className="text-[10px] tabular-nums">
                        ({formatUSD(activeSellingPrice)})
                      </span>
                    </div>
                  </div>
                  {isActiveAlreadyInBill && (
                    <button
                      type="button"
                      onClick={handleRemoveActiveFromBill}
                      className="w-7 h-7 rounded-lg border border-red-500/40 text-red-400 hover:bg-red-500/10 flex items-center justify-center shrink-0 transition-colors"
                      title="លុបចេញពីបុង"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFood(null);
                      setIsCatalogCollapsed(false);
                    }}
                    className="w-7 h-7 rounded-lg border border-neutral-700 bg-neutral-900 text-neutral-300 hover:text-neutral-100 flex items-center justify-center shrink-0 transition-colors"
                    title="បិទកាត"
                    aria-label="បិទកាត"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Row 2: Qty Controls & Editable Selling Price side-by-side */}
                <div className="grid grid-cols-2 gap-1.5">
                  {/* Qty Box */}
                  <div className="bg-neutral-900 px-2 py-1.5 rounded-xl border border-neutral-800 flex items-center justify-between gap-1">
                    <span className="text-[11px] font-bold text-neutral-300 shrink-0 hidden sm:inline">
                      ចំនួន:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setIsFreshQty(false);
                        setActiveQuantity((q) => Math.max(1, q - 1));
                      }}
                      className="w-7 h-7 rounded-lg bg-neutral-800 border border-neutral-700 flex items-center justify-center text-neutral-200 hover:bg-neutral-700 shrink-0 transition-colors"
                      aria-label="បន្ថយចំនួន"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min="1"
                      value={activeQuantity}
                      onChange={(e) => {
                        setIsFreshQty(false);
                        setActiveQuantity(Math.max(1, parseInt(e.target.value) || 1));
                      }}
                      className="w-full min-w-0 text-center bg-transparent text-sm font-extrabold text-neutral-100 tabular-nums focus:outline-none"
                      aria-label="ចំនួន"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setIsFreshQty(false);
                        setActiveQuantity((q) => q + 1);
                      }}
                      className="w-7 h-7 rounded-lg bg-neutral-800 border border-neutral-700 flex items-center justify-center text-neutral-200 hover:bg-neutral-700 shrink-0 transition-colors"
                      aria-label="បន្ថែមចំនួន"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveQuantity(1);
                        setIsFreshQty(true);
                      }}
                      className="w-6 h-7 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-[11px] font-bold text-neutral-300 border border-neutral-700 shrink-0 transition-colors"
                      title="កំណត់ចំនួនឡើងវិញ"
                    >
                      C
                    </button>
                  </div>

                  {/* Selling Price Box */}
                  <div className="bg-neutral-900 px-2 py-1.5 rounded-xl border border-neutral-800 flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => setActiveSellingPrice((p) => Math.max(0, p - 500))}
                      className="w-7 h-7 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-[11px] font-bold text-neutral-200 shrink-0 transition-colors"
                      title="-500៛"
                    >
                      −
                    </button>
                    <div className="flex-1 min-w-0 flex items-center justify-center gap-0.5">
                      <input
                        type="number"
                        step="500"
                        min="0"
                        value={activeSellingPrice}
                        onChange={(e) =>
                          setActiveSellingPrice(Math.max(0, parseFloat(e.target.value) || 0))
                        }
                        className="w-full min-w-0 bg-transparent text-center text-sm font-extrabold text-amber-400 tabular-nums focus:outline-none"
                        aria-label="ថ្លៃលក់"
                      />
                      <span className="text-[10px] font-bold text-amber-400 shrink-0">៛</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveSellingPrice((p) => p + 500)}
                      className="w-7 h-7 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-[11px] font-bold text-neutral-200 shrink-0 transition-colors"
                      title="+500៛"
                    >
                      +
                    </button>
                    {isPriceModified && (
                      <button
                        type="button"
                        onClick={() => setActiveSellingPrice(activeFood.sellingPrice)}
                        className="w-6 h-7 rounded-lg border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0 hover:bg-amber-500/10 transition-colors"
                        title={`ត្រឡប់តម្លៃដើម (${formatKHR(activeFood.sellingPrice)})`}
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Row 3: Ultra-Compact Numpad (0-9, ⌫) WITH Add-to-Table Button INSIDE! */}
                <div className="grid grid-cols-7 gap-1">
                  {[1, 2, 3, 4, 5, 6].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleQuantityDigit(num)}
                      className={`h-8 rounded-lg text-xs font-extrabold tabular-nums border transition-all ${
                        activeQuantity === num
                          ? 'bg-amber-500 text-neutral-950 border-amber-500 shadow-sm'
                          : 'bg-neutral-900 text-neutral-100 border-neutral-700 hover:border-amber-500/60 hover:text-amber-400'
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleQuantityBackspace}
                    className="h-8 rounded-lg text-xs font-bold border border-neutral-700 bg-neutral-900 text-neutral-200 hover:border-red-500/50 hover:text-red-400 flex items-center justify-center transition-colors"
                    title="លុបលេខចុងក្រោយ"
                    aria-label="លុបលេខចុងក្រោយ"
                  >
                    <Delete className="w-4 h-4" />
                  </button>

                  {[7, 8, 9, 0].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleQuantityDigit(num)}
                      className={`h-8 rounded-lg text-xs font-extrabold tabular-nums border transition-all ${
                        activeQuantity === num
                          ? 'bg-amber-500 text-neutral-950 border-amber-500 shadow-sm'
                          : 'bg-neutral-900 text-neutral-100 border-neutral-700 hover:border-amber-500/60 hover:text-amber-400'
                      }`}
                    >
                      {num}
                    </button>
                  ))}

                  {/* Integrated Add/Update Table Button inside Numpad */}
                  <button
                    type="button"
                    onClick={handleSaveActiveToBill}
                    className="col-span-3 h-8 rounded-lg theme-cta text-xs font-extrabold flex items-center justify-center gap-1 px-2 transition-all whitespace-nowrap overflow-hidden"
                  >
                    <Check className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />
                    <span className="truncate">
                      {isActiveAlreadyInBill
                        ? `កែប្រែ ${currentTable}`
                        : `បញ្ចូល ${currentTable}`}
                    </span>
                  </button>
                </div>

                {/* Row 4: Single-line Note + Subtotal + Profit */}
                <div className="flex items-center gap-2 pt-0.5">
                  <input
                    type="text"
                    value={activeNote}
                    onChange={(e) => setActiveNote(e.target.value)}
                    placeholder="ចំណាំ (មិនម្ទេស, ផ្អែមតិច...)"
                    className="flex-1 min-w-0 bg-neutral-900 border border-neutral-700 rounded-lg px-2.5 py-1 text-[11px] font-medium text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-amber-500"
                  />
                  <div className="shrink-0 flex items-center gap-2 px-2 py-1 rounded-lg bg-neutral-900 border border-neutral-800 text-[11px]">
                    <span className="font-extrabold text-neutral-100 tabular-nums">
                      {formatKHR(activeSubtotal)}
                    </span>
                    <span
                      className="font-extrabold tabular-nums"
                      style={{
                        color: activeProfit >= 0 ? 'var(--t-emerald-text)' : 'var(--t-rose-text)',
                      }}
                    >
                      {activeProfit >= 0 ? '+' : ''}
                      {formatKHR(activeProfit)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between py-1 px-1 text-xs">
                <span className="font-bold text-neutral-200">
                  កាតលក់: <span className="text-amber-400">{currentTable}</span>
                </span>
                <span className="font-medium text-neutral-400">
                  ជ្រើសរើសម្ហូបពីបញ្ជី ៣ ជួរ
                </span>
              </div>
            )}
          </div>

          {/* 2. បញ្ជីលក់សម្រាប់តុនេះ (Sales Bill Table) */}
          <div className="bg-neutral-850 border border-neutral-800 rounded-2xl shadow-sm flex flex-col overflow-hidden">
            {/* Header */}
            <div className="p-2.5 border-b border-neutral-800 flex items-center justify-between bg-neutral-900/50">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-amber-500" />
                <span className="text-xs font-bold text-neutral-100">
                  បញ្ជីលក់: <span className="text-amber-400">{currentTable}</span>
                </span>
                <span className="text-[11px] px-2 py-0.2 rounded-full bg-neutral-800 text-neutral-300 font-mono">
                  {currentTableOrders.length} មុខ
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {currentTableOrders.length > 0 && (
                  <button
                    type="button"
                    onClick={handleOpenTransferModal}
                    className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-amber-400 hover:text-amber-300 transition-colors text-xs font-semibold flex items-center gap-1 border border-neutral-700/80 shadow-sm"
                    title={`ផ្ទេរមុខម្ហូបទាំងអស់ពី ${currentTable} ទៅតុផ្សេង (រើទៅតុធំ)`}
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span>ផ្ទេរតុ</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleClearTableToIdle(currentTable)}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-neutral-800 transition-colors text-xs flex items-center gap-1"
                  title="សំអាតតុឱ្យត្រឡប់ទៅស្ថានភាពទំនេរ"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{currentTableOrders.length > 0 ? 'សំអាត' : 'ទំនេរ'}</span>
                </button>
              </div>
            </div>

            {/* Bill Table */}
            <div className="overflow-x-auto max-h-72 overflow-y-auto scrollbar-thin">
              {currentTableOrders.length === 0 ? (
                <div className="py-8 text-center text-xs text-neutral-500 space-y-1">
                  <p>មិនទាន់មានមុខម្ហូបក្នុង {currentTable} នៅឡើយទេ។</p>
                </div>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-800 text-[11px] text-neutral-400 bg-neutral-900/40">
                      <th className="py-2 px-2.5 font-medium">ល.រ</th>
                      <th className="py-2 px-2 font-medium">ឈ្មោះម្ហូប</th>
                      <th className="py-2 px-2 font-medium text-center">ចំនួន</th>
                      <th className="py-2 px-2 font-medium text-right">តម្លៃ</th>
                      <th className="py-2 px-2 font-medium text-right">សរុប</th>
                      <th className="py-2 px-2.5 font-medium text-center">សកម្មភាព</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-800/80">
                    {currentTableOrders.map((item, idx) => (
                      <tr
                        key={item.itemId}
                        className={`hover:bg-neutral-800/40 transition-colors ${
                          activeFood?.id === item.itemId ? 'bg-amber-500/10' : ''
                        }`}
                      >
                        <td className="py-2 px-2.5 text-neutral-500 font-mono text-[11px]">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-2">
                          <div className="font-medium text-neutral-200">{item.name}</div>
                          {item.note && (
                            <div className="text-[10px] text-amber-400/90">*{item.note}</div>
                          )}
                        </td>
                        <td className="py-2 px-2 text-center font-bold tabular-nums text-neutral-100">
                          {item.quantity}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums text-neutral-400">
                          <div>{formatKHR(item.sellingPrice)}</div>
                          {(() => {
                            const orig = foodItems.find((f) => f.id === item.itemId);
                            if (orig && orig.sellingPrice !== item.sellingPrice) {
                              return (
                                <span className="text-[9px] text-amber-400 font-semibold">
                                  កែតម្លៃ
                                </span>
                              );
                            }
                            return null;
                          })()}
                        </td>
                        <td className="py-2 px-2 text-right font-semibold tabular-nums text-neutral-100">
                          {formatKHR(item.sellingPrice * item.quantity)}
                        </td>
                        <td className="py-2 px-2.5 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleEditBillItem(item)}
                              className="p-1 rounded text-neutral-400 hover:text-amber-400 hover:bg-neutral-800 transition-colors"
                              title="កែប្រែ"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBillItem(item.itemId)}
                              className="p-1 rounded text-neutral-400 hover:text-red-400 hover:bg-neutral-800 transition-colors"
                              title="លុប"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Bill Summary Footer */}
            {currentTableOrders.length > 0 && (
              <div className="p-3 bg-neutral-900 border-t border-neutral-800 space-y-2">
                <div className="space-y-1 text-xs">
                  <div className="flex items-center justify-between text-emerald-400">
                    <span className="flex items-center gap-1 font-medium text-[11px]">
                      <TrendingUp className="w-3 h-3" />
                      សរុបចំណេញ:
                    </span>
                    <span className="tabular-nums font-bold font-mono">
                      +{formatKHR(totalProfit)} ({((totalProfit / (totalAmount || 1)) * 100).toFixed(0)}%)
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between border-t border-neutral-800 pt-1.5 text-neutral-100">
                    <div>
                      <span className="text-sm font-bold">សរុបបុង {currentTable}:</span>
                      <span className="text-[11px] text-neutral-400 ml-1.5">
                        ({formatUSD(totalAmount)})
                      </span>
                    </div>
                    <span className="text-base font-bold text-amber-400 tabular-nums">
                      {formatKHR(totalAmount)}
                    </span>
                  </div>
                </div>

                {/* Checkout Button */}
                <button
                  type="button"
                  onClick={handleOpenCheckout}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold text-xs sm:text-sm transition-colors shadow-md shadow-amber-500/20"
                >
                  <Receipt className="w-4 h-4" />
                  <span>គិតលុយ {currentTable} & បោះពុម្ពបុង</span>
                  <ChevronRight className="w-4 h-4 ml-auto" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Checkout Modal */}
      {isCheckoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md bg-neutral-900 border border-neutral-700 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-2.5">
              <div className="flex items-center gap-2">
                <Coins className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-bold text-neutral-100">
                  ទូទាត់ប្រាក់ {currentTable}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCheckoutModalOpen(false)}
                className="text-xs text-neutral-400 hover:text-neutral-200"
              >
                បិទ
              </button>
            </div>

            {/* Total due */}
            <div className="p-3 bg-neutral-850 rounded-xl border border-neutral-800 text-center space-y-0.5">
              <div className="text-[11px] text-neutral-400">ទឹកប្រាក់ត្រូវទូទាត់ ({currentTable})</div>
              <div className="text-xl font-bold text-amber-400 tabular-nums">
                {formatKHR(totalAmount)}
              </div>
              <div className="text-xs text-neutral-400 tabular-nums">{formatUSD(totalAmount)}</div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-300">វិធីទូទាត់:</label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cash')}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                    paymentMethod === 'cash'
                      ? 'bg-amber-500 text-neutral-950 border-amber-500 shadow-sm'
                      : 'bg-neutral-850 text-neutral-300 border-neutral-800 hover:bg-neutral-800'
                  }`}
                >
                  <DollarSign className="w-4 h-4 mb-1" />
                  <span>សាច់ប្រាក់សុទ្ធ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('khqr')}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                    paymentMethod === 'khqr'
                      ? 'bg-amber-500 text-neutral-950 border-amber-500 shadow-sm'
                      : 'bg-neutral-850 text-neutral-300 border-neutral-800 hover:bg-neutral-800'
                  }`}
                >
                  <QrCode className="w-4 h-4 mb-1" />
                  <span>ស្កេន KHQR</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                    paymentMethod === 'card'
                      ? 'bg-amber-500 text-neutral-950 border-amber-500 shadow-sm'
                      : 'bg-neutral-850 text-neutral-300 border-neutral-800 hover:bg-neutral-800'
                  }`}
                >
                  <CreditCard className="w-4 h-4 mb-1" />
                  <span>កាតធនាគារ</span>
                </button>
              </div>
            </div>

            {/* If Cash payment */}
            {paymentMethod === 'cash' ? (
              <div className="space-y-2">
                <div>
                  <label className="text-xs text-neutral-300 block mb-1">
                    ប្រាក់ទទួលពីអតិថិជន (៛):
                  </label>
                  <input
                    type="number"
                    step="500"
                    value={cashReceived || ''}
                    onChange={(e) => setCashReceived(parseFloat(e.target.value) || 0)}
                    className="w-full bg-neutral-850 border border-neutral-700 rounded-xl px-3 py-1.5 text-sm text-neutral-100 font-bold focus:outline-none focus:border-amber-500 tabular-nums"
                  />
                </div>

                <div className="flex items-center gap-1 flex-wrap">
                  {[totalAmount, 20000, 40000, 50000, 100000].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCashReceived(val)}
                      className="px-2 py-0.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-[10px] text-neutral-300 transition-colors"
                    >
                      {formatKHR(val)}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between p-2.5 bg-neutral-850 rounded-xl border border-neutral-800 text-xs">
                  <span className="text-neutral-400">ប្រាក់អាប់ជូន:</span>
                  <span
                    className={`font-bold tabular-nums ${
                      cashReceived >= totalAmount ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {cashReceived >= totalAmount
                      ? formatKHR(cashReceived - totalAmount)
                      : 'នៅខ្វះ ' + formatKHR(totalAmount - cashReceived)}
                  </span>
                </div>
              </div>
            ) : paymentMethod === 'khqr' ? (
              <div className="p-3 bg-neutral-850 rounded-xl border border-neutral-800 text-center space-y-1.5">
                <div className="w-32 h-32 mx-auto bg-white p-2 rounded-xl flex items-center justify-center">
                  <div className="text-center">
                    <QrCode className="w-24 h-24 text-neutral-900 mx-auto" />
                    <div className="text-[8px] font-bold text-red-600">KHQR PAY</div>
                  </div>
                </div>
                <p className="text-xs text-neutral-300 font-medium">ស្កេនទូទាត់ {formatKHR(totalAmount)}</p>
              </div>
            ) : (
              <div className="p-3 bg-neutral-850 rounded-xl border border-neutral-800 text-center text-xs text-neutral-300">
                សូមរៀបចំម៉ាស៊ីន POS ឬប៉ះកាត (Tap to Pay)
              </div>
            )}

            {/* Confirm Checkout Button */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsCheckoutModalOpen(false)}
                className="flex-1 px-3 py-2 rounded-xl border border-neutral-700 text-neutral-300 hover:bg-neutral-800 text-xs font-semibold transition-colors"
              >
                ត្រឡប់ក្រោយ
              </button>
              <button
                type="button"
                onClick={handleConfirmCheckout}
                disabled={paymentMethod === 'cash' && cashReceived < totalAmount}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-neutral-950 text-xs font-bold transition-colors shadow-md shadow-amber-500/20"
              >
                <Check className="w-3.5 h-3.5" />
                <span>បញ្ចប់ការលក់ & បោះពុម្ព</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. TRANSFER TABLE MODAL (ផ្ទេរតុ / រើភ្ញៀវទៅតុធំជាង)     */}
      {/* ========================================================= */}
      {isTransferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="relative w-full max-w-lg bg-neutral-900 border border-neutral-700 rounded-2xl p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto scrollbar-thin">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <ArrowRightLeft className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-neutral-100">
                    ផ្ទេរមុខម្ហូប / ប្តូរតុ (Transfer Table)
                  </h3>
                  <p className="text-[11px] text-neutral-400">
                    រើភ្ញៀវពី <span className="text-amber-400 font-semibold">{currentTable}</span> ទៅតុធំជាង ឬតុទំនេរផ្សេងទៀត
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsTransferModalOpen(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Current Source Order Details */}
            <div className="p-3 bg-neutral-850 rounded-xl border border-neutral-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-400">តុដើមដែលត្រូវផ្ទេរ:</span>
                <span className="font-bold text-amber-400 px-2 py-0.5 rounded-lg bg-neutral-900 border border-neutral-700">
                  {currentTable}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-neutral-400">ចំនួនកុម្ម៉ង់:</span>
                <span className="font-semibold text-neutral-200 tabular-nums">
                  {currentTableOrders.length} មុខ · សរុប {formatKHR(totalAmount)} ({formatUSD(totalAmount)})
                </span>
              </div>

              {/* Items preview */}
              <div className="pt-1.5 border-t border-neutral-800/80 text-[11px] text-neutral-400 flex flex-wrap gap-1.5">
                {currentTableOrders.slice(0, 4).map((it) => (
                  <span
                    key={it.itemId}
                    className="px-2 py-0.5 rounded-md bg-neutral-900 border border-neutral-800 text-neutral-300"
                  >
                    {it.name} x{it.quantity}
                  </span>
                ))}
                {currentTableOrders.length > 4 && (
                  <span className="px-2 py-0.5 rounded-md bg-neutral-900 text-amber-400 font-medium">
                    +{currentTableOrders.length - 4} មុខទៀត
                  </span>
                )}
              </div>
            </div>

            {/* Target Table Selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-neutral-200">
                  ជ្រើសរើសតុគោលដៅ (តុដែលត្រូវរើទៅ):
                </label>
                <button
                  type="button"
                  onClick={() => setIsCreatingTransferTable(!isCreatingTransferTable)}
                  className="text-amber-400 hover:text-amber-300 text-xs font-semibold flex items-center gap-1"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>+ បង្កើតតុថ្មី</span>
                </button>
              </div>

              {/* Inline create new table form */}
              {isCreatingTransferTable && (
                <form
                  onSubmit={handleCreateAndSelectTransferTable}
                  className="flex items-center gap-2 p-2 bg-neutral-850 rounded-xl border border-amber-500/40"
                >
                  <input
                    type="text"
                    required
                    autoFocus
                    value={newTransferTableName}
                    onChange={(e) => setNewTransferTableName(e.target.value)}
                    placeholder="វាយឈ្មោះតុ (ឧ. តុ ៦, តុ ធំ ១)..."
                    className="flex-1 bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-1 text-xs text-neutral-100 focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1 bg-amber-500 hover:bg-amber-600 text-neutral-950 font-bold text-xs rounded-lg transition-colors whitespace-nowrap"
                  >
                    បង្កើត & ជ្រើសរើស
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreatingTransferTable(false)}
                    className="p-1 text-neutral-400 hover:text-neutral-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </form>
              )}

              {/* Grid of tables */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto scrollbar-thin p-1.5">
                {tablesList
                  .filter((tbl) => tbl !== currentTable)
                  .map((tbl) => {
                    const items = ordersByTable[tbl] || [];
                    const isOccupied = items.length > 0;
                    const isSelected = targetTableForTransfer === tbl;
                    const tblTotal = items.reduce(
                      (acc, it) => acc + it.sellingPrice * it.quantity,
                      0
                    );
                    const cap = getTableCapacityMeta(tbl);
                    const CapacityIcon =
                      cap.kind === 'vip'
                        ? Crown
                        : cap.kind === 'takeaway'
                        ? ShoppingBag
                        : Users;

                    return (
                      <button
                        key={tbl}
                        type="button"
                        onClick={() => setTargetTableForTransfer(tbl)}
                        className={`theme-card table-card-interactive group p-2.5 rounded-xl border text-left relative flex flex-col justify-between gap-1.5 ${
                          isSelected
                            ? 'bg-amber-500 text-neutral-950 border-amber-400 shadow-md ring-2 ring-amber-400/40 font-bold'
                            : isOccupied
                            ? 'bg-neutral-850 text-neutral-300 border-amber-500/40 hover:bg-neutral-800'
                            : 'bg-neutral-850 text-neutral-200 border-neutral-800 hover:border-neutral-700 hover:bg-neutral-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5 w-full">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="w-6 h-6 rounded-md flex items-center justify-center shrink-0 border transition-transform duration-200 group-hover:scale-110"
                              style={
                                isSelected
                                  ? {
                                      backgroundColor: 'rgba(0,0,0,0.16)',
                                      borderColor: 'rgba(0,0,0,0.12)',
                                      color: 'var(--t-accent-on-solid)',
                                    }
                                  : isOccupied
                                  ? {
                                      backgroundColor: 'var(--t-accent-soft)',
                                      borderColor: 'var(--t-accent-soft-border)',
                                      color: 'var(--t-accent)',
                                    }
                                  : {
                                      backgroundColor: 'var(--t-emerald-soft)',
                                      borderColor: 'var(--t-emerald-border)',
                                      color: 'var(--t-emerald-text)',
                                    }
                              }
                            >
                              <CapacityIcon className="w-3.5 h-3.5" />
                            </span>
                            <span className="text-xs font-bold truncate">{tbl}</span>
                          </div>
                          {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </div>

                        <div className="flex items-center justify-between gap-1 w-full text-[10px]">
                          {isOccupied ? (
                            <span
                              className={`${
                                isSelected ? 'text-neutral-950' : 'text-amber-400'
                              } font-medium truncate inline-flex items-center gap-1`}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full animate-pulse shrink-0"
                                style={{
                                  backgroundColor: isSelected
                                    ? 'var(--t-accent-on-solid)'
                                    : 'var(--t-amber)',
                                }}
                              />
                              {items.length} មុខ · {formatKHR(tblTotal)}
                            </span>
                          ) : (
                            <span
                              className={`${
                                isSelected ? 'text-neutral-900/80' : 'text-emerald-400'
                              } font-medium inline-flex items-center gap-1`}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{
                                  backgroundColor: isSelected
                                    ? 'currentColor'
                                    : 'var(--t-emerald)',
                                }}
                              />
                              ទំនេរ
                            </span>
                          )}

                          <span
                            className="px-1.5 py-0.5 rounded text-[9px] font-bold border shrink-0"
                            style={
                              isSelected
                                ? {
                                    backgroundColor: 'rgba(0,0,0,0.14)',
                                    borderColor: 'rgba(0,0,0,0.1)',
                                    color: 'var(--t-accent-on-solid)',
                                  }
                                : {
                                    backgroundColor: 'var(--t-surface-elevated)',
                                    borderColor: 'var(--t-border-strong)',
                                    color: 'var(--t-text-muted)',
                                  }
                            }
                          >
                            {cap.labelKm}
                          </span>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* Transfer Consequence Hint */}
            {targetTableForTransfer && (
              <div
                className={`p-3 rounded-xl border text-xs space-y-1 ${
                  (ordersByTable[targetTableForTransfer]?.length || 0) > 0
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                    : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                }`}
              >
                <div className="font-semibold flex items-center gap-1.5">
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>
                    {(ordersByTable[targetTableForTransfer]?.length || 0) > 0
                      ? `តុ "${targetTableForTransfer}" មានកុម្ម៉ង់ស្រាប់ (${ordersByTable[targetTableForTransfer]?.length} មុខ)៖`
                      : `តុ "${targetTableForTransfer}" កំពុងទំនេរ៖`}
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-neutral-300">
                  {(ordersByTable[targetTableForTransfer]?.length || 0) > 0
                    ? `មុខម្ហូបទាំងអស់ចំនួន ${currentTableOrders.length} មុខពី "${currentTable}" នឹងត្រូវបូកបញ្ចូលគ្នា (Merge) ជាមួយកុម្ម៉ង់ចាស់ក្នុង "${targetTableForTransfer}" ហើយ "${currentTable}" នឹងទំនេរវិញ។`
                    : `មុខម្ហូបទាំងអស់ចំនួន ${currentTableOrders.length} មុខ នឹងត្រូវរើទៅកាន់ "${targetTableForTransfer}" ទាំងស្រុង ហើយ "${currentTable}" នឹងទំនេរវិញ។`}
                </p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center gap-2 pt-2 border-t border-neutral-800">
              <button
                type="button"
                onClick={() => setIsTransferModalOpen(false)}
                className="flex-1 px-3 py-2 rounded-xl border border-neutral-700 text-neutral-300 hover:bg-neutral-800 text-xs font-semibold transition-colors"
              >
                បោះបង់
              </button>
              <button
                type="button"
                onClick={handleConfirmTransfer}
                disabled={!targetTableForTransfer || targetTableForTransfer === currentTable}
                className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-neutral-950 text-xs font-bold transition-colors shadow-md shadow-amber-500/20"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>
                  {targetTableForTransfer
                    ? `ផ្ទេរទៅ ${targetTableForTransfer}`
                    : 'សូមជ្រើសរើសតុ'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Confirmation Dialog for Add Table / Delete Table / Clear Table */}
      <ConfirmDialog
        isOpen={!!pendingConfirm}
        title={
          pendingConfirm?.type === 'add-table'
            ? 'បញ្ជាក់ការបន្ថែមតុថ្មី'
            : pendingConfirm?.type === 'delete-table'
            ? 'បញ្ជាក់ការលុបតុ'
            : 'បញ្ជាក់ការសំអាតតុ'
        }
        message={
          pendingConfirm?.type === 'add-table'
            ? `តើលោកអ្នកពិតជាចង់បន្ថែមតុថ្មី "${pendingConfirm.tableName}" ចូលក្នុងបញ្ជីមែនទេ?`
            : pendingConfirm?.type === 'delete-table'
            ? `តើលោកអ្នកពិតជាចង់លុបតុ "${pendingConfirm.tableName}" ចេញពីប្រព័ន្ធមែនទេ?`
            : `តើលោកអ្នកពិតជាចង់សំអាតកុម្ម៉ង់ទាំងអស់សម្រាប់ "${pendingConfirm?.tableName || ''}" ឱ្យត្រឡប់ទៅស្ថានភាពទំនេរ (Idle) មែនទេ?`
        }
        warningText={
          pendingConfirm?.type === 'delete-table' && pendingConfirm.itemCount > 0
            ? `ប្រយ័ត្ន៖ តុ "${pendingConfirm.tableName}" កំពុងមានមុខម្ហូបចំនួន ${pendingConfirm.itemCount} មុខ! ការលុបតុនេះនឹងលុបទិន្នន័យកុម្ម៉ង់ទាំងនោះផងដែរ។`
            : pendingConfirm?.type === 'clear-table'
            ? `មុខម្ហូបចំនួន ${pendingConfirm.itemCount} មុខនឹងត្រូវសំអាតចេញ ហើយស្ថានភាពតុនឹងត្រឡប់ទៅ "ទំនេរ"។`
            : undefined
        }
        confirmLabel={
          pendingConfirm?.type === 'add-table'
            ? 'បញ្ជាក់បន្ថែម'
            : pendingConfirm?.type === 'delete-table'
            ? 'បញ្ជាក់លុបតុ'
            : 'បញ្ជាក់សំអាត'
        }
        cancelLabel="បោះបង់"
        variant={
          pendingConfirm?.type === 'delete-table'
            ? 'danger'
            : pendingConfirm?.type === 'clear-table'
            ? 'warning'
            : 'primary'
        }
        onConfirm={handleExecuteConfirm}
        onCancel={() => setPendingConfirm(null)}
      />
    </div>
  );
}

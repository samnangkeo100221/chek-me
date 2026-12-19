'use client';

import React, { useState, useEffect, useSyncExternalStore, useMemo } from 'react';
import { FoodItem, OrderItem, SaleReceipt, ThemeMode, ViewMode } from '@/lib/types';
import { DEFAULT_TABLES, INITIAL_FOOD_ITEMS, INITIAL_SALES_RECEIPTS } from '@/lib/data';
import { THEME_STORAGE_KEY, applyThemeToDocument, getSavedThemeMode } from '@/lib/theme';
import Navbar from '@/components/Navbar';
import BottomNav from '@/components/BottomNav';
import POSView from '@/components/POSView';
import FoodManagementView from '@/components/FoodManagementView';
import ReportsView from '@/components/ReportsView';
import ReceiptModal from '@/components/ReceiptModal';
import SettingsModal from '@/components/SettingsModal';
import ConfirmDialog from '@/components/ConfirmDialog';

const FOOD_STORAGE_KEY = 'chak_mey_pos_foods_v2';
const RECEIPT_STORAGE_KEY = 'chak_mey_pos_receipts_v2';
const TABLE_ORDERS_STORAGE_KEY = 'chak_mey_pos_table_orders_v2';
const TABLES_LIST_STORAGE_KEY = 'chak_mey_pos_tables_v1';

const emptySubscribe = () => () => {};

// Initial sample table orders
const INITIAL_TABLE_ORDERS: Record<string, OrderItem[]> = {
  'តុ ១': [
    {
      itemId: 'food-1',
      name: 'បាយឆាសាច់គោ',
      category: 'បាយ និង ឆា',
      initialLetter: 'ប',
      image: '',
      costPrice: 8000,
      sellingPrice: 14000,
      quantity: 2,
    },
    {
      itemId: 'food-10',
      name: 'កាហ្វេទឹកដោះគោទឹកកក',
      category: 'ភេសជ្ជៈ',
      initialLetter: 'ក',
      image: '',
      costPrice: 2000,
      sellingPrice: 5000,
      quantity: 2,
    },
  ],
  'តុ ៣': [
    {
      itemId: 'food-3',
      name: 'ឡុកឡាក់សាច់គោបារាំង',
      category: 'បាយ និង ឆា',
      initialLetter: 'ឡ',
      image: '',
      costPrice: 10000,
      sellingPrice: 18000,
      quantity: 1,
    },
    {
      itemId: 'food-11',
      name: 'តែក្រូចឆ្មារទឹកកក',
      category: 'ភេសជ្ជៈ',
      initialLetter: 'ត',
      image: '',
      costPrice: 1800,
      sellingPrice: 4500,
      quantity: 2,
    },
  ],
};

export default function HomePage() {
  const isClient = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const [currentView, setCurrentView] = useState<ViewMode>('pos');

  // 4-Theme State persisted in localStorage
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getSavedThemeMode());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Sync theme root classes on <html> whenever themeMode changes
  useEffect(() => {
    applyThemeToDocument(themeMode);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    } catch (e) {
      console.warn('Failed to save theme mode:', e);
    }
  }, [themeMode]);

  // Persistent tables list
  const [tablesList, setTablesList] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(TABLES_LIST_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch (e) {
        console.warn('Failed to load tables list:', e);
      }
    }
    return DEFAULT_TABLES;
  });

  // Active selected table for ordering ('តុ ១', 'តុ ២', ...)
  const [activeTable, setActiveTable] = useState<string>('តុ ១');

  const [foodItems, setFoodItems] = useState<FoodItem[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(FOOD_STORAGE_KEY);
        if (stored) return JSON.parse(stored);
      } catch (e) {
        console.warn('Failed to load foods:', e);
      }
    }
    return INITIAL_FOOD_ITEMS;
  });

  // Table-by-table active orders
  const [ordersByTable, setOrdersByTable] = useState<Record<string, OrderItem[]>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(TABLE_ORDERS_STORAGE_KEY);
        if (stored) return JSON.parse(stored);
      } catch (e) {
        console.warn('Failed to load table orders:', e);
      }
    }
    return INITIAL_TABLE_ORDERS;
  });

  const [salesReceipts, setSalesReceipts] = useState<SaleReceipt[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(RECEIPT_STORAGE_KEY);
        if (stored) return JSON.parse(stored);
      } catch (e) {
        console.warn('Failed to load receipts:', e);
      }
    }
    return INITIAL_SALES_RECEIPTS;
  });

  // Newly completed sale for receipt preview
  const [completedReceipt, setCompletedReceipt] = useState<SaleReceipt | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  // Confirm reset default foods dialog
  const [isResetFoodsConfirmOpen, setIsResetFoodsConfirmOpen] = useState(false);

  // Number of currently occupied tables
  const occupiedTableCount = useMemo(() => {
    return Object.values(ordersByTable).filter((items) => items && items.length > 0).length;
  }, [ordersByTable]);

  // Persist tables list
  const saveTablesList = (next: string[]) => {
    setTablesList(next);
    try {
      localStorage.setItem(TABLES_LIST_STORAGE_KEY, JSON.stringify(next));
    } catch (e) {
      console.warn('Failed to save tables list:', e);
    }
  };

  const handleAddTable = (tableName: string) => {
    if (!tablesList.includes(tableName)) {
      saveTablesList([...tablesList, tableName]);
    }
  };

  const handleDeleteTable = (tableName: string) => {
    if (tablesList.length <= 1) return;
    const nextTables = tablesList.filter((t) => t !== tableName);
    saveTablesList(nextTables);

    setOrdersByTable((prev) => {
      const next = { ...prev };
      delete next[tableName];
      try {
        localStorage.setItem(TABLE_ORDERS_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });

    if (activeTable === tableName && nextTables.length > 0) {
      setActiveTable(nextTables[0]);
    }
  };

  // Save food items to localStorage
  const handleUpdateFoodItems = (items: FoodItem[]) => {
    setFoodItems(items);
    try {
      localStorage.setItem(FOOD_STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.warn('Failed to save foods to localStorage:', e);
    }
  };

  const handleAddFood = (newItem: FoodItem) => {
    const updated = [newItem, ...foodItems];
    handleUpdateFoodItems(updated);
  };

  const handleUpdateFood = (updatedItem: FoodItem) => {
    const updated = foodItems.map((f) => (f.id === updatedItem.id ? updatedItem : f));
    handleUpdateFoodItems(updated);
  };

  const handleDeleteFood = (id: string) => {
    const updated = foodItems.filter((f) => f.id !== id);
    handleUpdateFoodItems(updated);
    // Remove from all active table orders if present
    setOrdersByTable((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((tbl) => {
        next[tbl] = next[tbl].filter((it) => it.itemId !== id);
      });
      try {
        localStorage.setItem(TABLE_ORDERS_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleResetDefaultFoods = () => {
    setIsResetFoodsConfirmOpen(true);
  };

  // Update order items for a specific table
  const handleUpdateTableOrder = (table: string, newItems: OrderItem[]) => {
    setOrdersByTable((prev) => {
      const next = { ...prev, [table]: newItems };
      try {
        localStorage.setItem(TABLE_ORDERS_STORAGE_KEY, JSON.stringify(next));
      } catch (e) {
        console.warn('Failed to save table order:', e);
      }
      return next;
    });
  };

  // Transfer all orders from one table to another (move / merge to larger table)
  const handleTransferTableOrder = (sourceTable: string, targetTable: string) => {
    if (!sourceTable || !targetTable || sourceTable === targetTable) return;
    setOrdersByTable((prev) => {
      const sourceItems = prev[sourceTable] || [];
      if (sourceItems.length === 0) return prev;
      const targetItems = prev[targetTable] || [];

      // Merge items: combine quantities for matching itemId, note, and sellingPrice
      const merged: OrderItem[] = [...targetItems];
      sourceItems.forEach((sItem) => {
        const existingIdx = merged.findIndex(
          (t) =>
            t.itemId === sItem.itemId &&
            (t.note || '') === (sItem.note || '') &&
            t.sellingPrice === sItem.sellingPrice
        );
        if (existingIdx >= 0) {
          merged[existingIdx] = {
            ...merged[existingIdx],
            quantity: merged[existingIdx].quantity + sItem.quantity,
          };
        } else {
          merged.push({ ...sItem });
        }
      });

      const next = {
        ...prev,
        [sourceTable]: [],
        [targetTable]: merged,
      };

      try {
        localStorage.setItem(TABLE_ORDERS_STORAGE_KEY, JSON.stringify(next));
      } catch (e) {
        console.warn('Failed to save transferred orders:', e);
      }
      return next;
    });

    // Auto-switch to the target table so the cashier immediately sees the transferred orders
    setActiveTable(targetTable);
  };

  // Complete Sale for a table
  const handleCompleteSale = (receipt: SaleReceipt) => {
    const updatedReceipts = [receipt, ...salesReceipts];
    setSalesReceipts(updatedReceipts);
    try {
      localStorage.setItem(RECEIPT_STORAGE_KEY, JSON.stringify(updatedReceipts));
    } catch (e) {
      console.warn('Failed to save sale receipt to localStorage:', e);
    }
    // Show thermal receipt modal immediately
    setCompletedReceipt(receipt);
    setIsReceiptModalOpen(true);
  };

  if (!isClient) {
    return (
      <div
        className="min-h-screen flex items-center justify-center text-sm font-['Kantumruy_Pro',sans-serif]"
        style={{ color: 'var(--t-text-muted)' }}
      >
        កំពុងដំណើរការកម្មវិធី អាហារដ្ឋាន ចឹកមី...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col font-['Kantumruy_Pro',sans-serif]">
      {/* Top Header with 4-Theme Segmented Switcher & Gear Menu */}
      <Navbar
        currentView={currentView}
        activeTable={activeTable}
        themeMode={themeMode}
        onChangeTheme={setThemeMode}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Main View Area (with padding-bottom for BottomNav) */}
      <main className="flex-1 pb-24">
        {currentView === 'pos' && (
          <POSView
            foodItems={foodItems}
            ordersByTable={ordersByTable}
            tablesList={tablesList}
            activeTable={activeTable}
            onSelectTable={setActiveTable}
            onAddTable={handleAddTable}
            onDeleteTable={handleDeleteTable}
            onUpdateTableOrder={handleUpdateTableOrder}
            onTransferTableOrder={handleTransferTableOrder}
            onCompleteSale={handleCompleteSale}
          />
        )}

        {currentView === 'food' && (
          <FoodManagementView
            foodItems={foodItems}
            onAddFood={handleAddFood}
            onUpdateFood={handleUpdateFood}
            onDeleteFood={handleDeleteFood}
            onResetDefaultFoods={handleResetDefaultFoods}
          />
        )}

        {currentView === 'reports' && (
          <ReportsView salesReceipts={salesReceipts} themeMode={themeMode} />
        )}
      </main>

      {/* របាទំព័រទាំងបី ដាក់មកខាងក្រោម (Bottom Navigation Bar) */}
      <BottomNav
        currentView={currentView}
        onViewChange={(v) => {
          setCurrentView(v);
        }}
        occupiedTableCount={occupiedTableCount}
      />

      {/* Settings Modal (4-Theme Gallery) */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        themeMode={themeMode}
        onChangeTheme={setThemeMode}
      />

      {/* Checkout Receipt Modal */}
      <ReceiptModal
        receipt={completedReceipt}
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
      />

      {/* Reset Default Foods Confirm Dialog */}
      <ConfirmDialog
        isOpen={isResetFoodsConfirmOpen}
        title="បញ្ជាក់ការកំណត់មុខម្ហូបដើម"
        message="តើលោកអ្នកពិតជាចង់កំណត់មុខម្ហូបដើមឡើងវិញមែនទេ?"
        warningText="មុខម្ហូបដែលអ្នកបានបន្ថែម ឬកែប្រែដោយខ្លួនឯងនឹងត្រូវជំនួសដោយបញ្ជីគំរូដើម។"
        confirmLabel="កំណត់ឡើងវិញ"
        cancelLabel="បោះបង់"
        variant="warning"
        onConfirm={() => {
          handleUpdateFoodItems(INITIAL_FOOD_ITEMS);
          setIsResetFoodsConfirmOpen(false);
        }}
        onCancel={() => setIsResetFoodsConfirmOpen(false)}
      />
    </div>
  );
}

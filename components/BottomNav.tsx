'use client';

import React from 'react';
import { ViewMode } from '@/lib/types';
import { ShoppingBag, Utensils, BarChart3 } from 'lucide-react';

interface BottomNavProps {
  currentView: ViewMode;
  onViewChange: (view: ViewMode) => void;
  occupiedTableCount: number;
}

export default function BottomNav({
  currentView,
  onViewChange,
  occupiedTableCount,
}: BottomNavProps) {
  const tabs: { id: ViewMode; label: string; icon: React.ReactNode; showBadge?: boolean }[] = [
    {
      id: 'pos',
      label: 'ទំព័រលក់',
      icon: (
        <ShoppingBag
          className={`w-5 h-5 transition-transform duration-200 ${
            currentView === 'pos' ? 'scale-110' : 'group-hover:scale-105'
          }`}
        />
      ),
      showBadge: true,
    },
    {
      id: 'food',
      label: 'ទំព័រអាហារ',
      icon: (
        <Utensils
          className={`w-5 h-5 transition-transform duration-200 ${
            currentView === 'food' ? 'scale-110' : 'group-hover:scale-105'
          }`}
        />
      ),
    },
    {
      id: 'reports',
      label: 'របាយការណ៍',
      icon: (
        <BarChart3
          className={`w-5 h-5 transition-transform duration-200 ${
            currentView === 'reports' ? 'scale-110' : 'group-hover:scale-105'
          }`}
        />
      ),
    },
  ];

  return (
    <nav className="no-print fixed bottom-0 left-0 right-0 z-40 theme-bottom-nav shadow-2xl">
      <div className="max-w-lg mx-auto flex items-center justify-around px-4 py-2">
        {tabs.map((tab) => {
          const isActive = currentView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onViewChange(tab.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 px-4 rounded-2xl transition-all duration-200 group min-w-[90px] ${
                isActive ? 'font-bold' : 'hover:opacity-90'
              }`}
              style={{
                color: isActive ? 'var(--t-accent)' : 'var(--t-text-muted)',
              }}
            >
              {isActive && (
                <span
                  className="absolute -top-2 w-8 h-1 rounded-full"
                  style={{
                    background: 'var(--t-cta-bg)',
                    boxShadow: 'var(--t-cta-shadow)',
                  }}
                />
              )}
              <div className="relative">
                {tab.icon}
                {tab.showBadge && occupiedTableCount > 0 && (
                  <span className="absolute -top-1.5 -right-4 px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums shadow-sm theme-cta">
                    {occupiedTableCount} តុ
                  </span>
                )}
              </div>
              <span className="text-xs mt-1 tracking-tight">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

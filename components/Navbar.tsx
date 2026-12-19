'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ThemeMode, ViewMode } from '@/lib/types';
import { THEME_LIST } from '@/lib/theme';
import { getThemeIcon } from './SettingsModal';
import { Check, PlusCircle, Settings, Store, Palette } from 'lucide-react';

interface NavbarProps {
  currentView: ViewMode;
  activeTable?: string;
  themeMode: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  onOpenSettings: () => void;
  onOpenNewFoodModal?: () => void;
}

export default function Navbar({
  currentView,
  activeTable,
  themeMode,
  onChangeTheme,
  onOpenSettings,
  onOpenNewFoodModal,
}: NavbarProps) {
  const [isGearOpen, setIsGearOpen] = useState(false);
  const gearRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (gearRef.current && !gearRef.current.contains(e.target as Node)) {
        setIsGearOpen(false);
      }
    };
    if (isGearOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isGearOpen]);

  return (
    <header className="no-print sticky top-0 z-30 w-full theme-header">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 h-16">
        {/* Zone 1: Brand title & dynamic crest badge */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center font-bold theme-crest">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <span className="text-base sm:text-lg font-extrabold tracking-tight whitespace-nowrap block theme-title-gradient">
              អាហារដ្ឋាន ចឹកមី
            </span>
            <span
              className="text-[10px] -mt-0.5 block font-medium"
              style={{ color: 'var(--t-text-muted)' }}
            >
              CHAK MEY RESTAURANT · POS
            </span>
          </div>
        </div>

        {/* Zone 2: Contextual Indicator (desktop) */}
        <div className="hidden lg:flex items-center gap-2">
          {currentView === 'pos' ? (
            <div
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs"
              style={{
                backgroundColor: 'var(--t-surface-nested)',
                borderColor: 'var(--t-border-strong)',
                color: 'var(--t-text-secondary)',
              }}
            >
              <span style={{ color: 'var(--t-text-muted)' }}>Tab តុបច្ចុប្បន្ន:</span>
              <span
                className="font-bold px-2 py-0.5 rounded-md border"
                style={{
                  backgroundColor: 'var(--t-accent-soft)',
                  borderColor: 'var(--t-accent-soft-border)',
                  color: 'var(--t-accent)',
                }}
              >
                {activeTable || 'តុ ១'}
              </span>
            </div>
          ) : (
            <div className="text-xs font-medium" style={{ color: 'var(--t-text-muted)' }}>
              ប្រព័ន្ធលក់ និងគ្រប់គ្រងអាហារដ្ឋាន
            </div>
          )}
        </div>

        {/* Zone 3: Segmented 4-Theme Switcher + Gear Menu + Rate/CTA */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Compact Segmented 4-Theme Switcher */}
          <div
            className="hidden sm:flex items-center p-1 rounded-xl border gap-0.5"
            style={{
              backgroundColor: 'var(--t-surface-inset)',
              borderColor: 'var(--t-border-strong)',
            }}
            role="group"
            aria-label="ជ្រើសរើស Theme"
          >
            {THEME_LIST.map((t) => {
              const isActive = themeMode === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeTheme(t.id)}
                  title={`${t.labelKm} (${t.labelEn})`}
                  aria-label={`${t.labelKm} (${t.labelEn})`}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition-all duration-150 whitespace-nowrap ${
                    isActive ? 'theme-cta' : 'hover:opacity-90'
                  }`}
                  style={
                    isActive
                      ? undefined
                      : {
                          color: 'var(--t-text-muted)',
                        }
                  }
                >
                  {getThemeIcon(t.id, 'w-3.5 h-3.5')}
                  <span className="hidden md:inline">{t.shortLabelKm}</span>
                </button>
              );
            })}
          </div>

          {/* Exchange rate chip (compact on tablet/desktop) */}
          {currentView === 'food' && onOpenNewFoodModal ? (
            <button
              type="button"
              onClick={onOpenNewFoodModal}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all theme-cta whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4" />
              <span className="hidden sm:inline">បញ្ចូលមុខម្ហូប</span>
            </button>
          ) : (
            <div
              className="hidden xl:flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-xl border font-mono"
              style={{
                backgroundColor: 'var(--t-surface-nested)',
                borderColor: 'var(--t-border-strong)',
                color: 'var(--t-text-muted)',
              }}
            >
              <span>អត្រា:</span>
              <span className="font-semibold" style={{ color: 'var(--t-text-primary)' }}>
                1$ = 4,100៛
              </span>
            </div>
          )}

          {/* Gear Menu Dropdown */}
          <div className="relative" ref={gearRef}>
            <button
              type="button"
              onClick={() => setIsGearOpen((prev) => !prev)}
              className="w-9 h-9 rounded-xl border flex items-center justify-center transition-all hover:brightness-105"
              style={{
                backgroundColor: isGearOpen ? 'var(--t-accent-soft)' : 'var(--t-surface-nested)',
                borderColor: isGearOpen ? 'var(--t-accent)' : 'var(--t-border-strong)',
                color: isGearOpen ? 'var(--t-accent)' : 'var(--t-text-secondary)',
              }}
              title="ការកំណត់ & Theme"
              aria-label="ការកំណត់"
            >
              <Settings className={`w-4 h-4 transition-transform duration-200 ${isGearOpen ? 'rotate-45' : ''}`} />
            </button>

            {isGearOpen && (
              <div
                className="absolute right-0 mt-2 w-64 rounded-2xl border p-2 shadow-2xl z-50 theme-card animate-in fade-in duration-150"
                style={{
                  backgroundColor: 'var(--t-surface-card)',
                  borderColor: 'var(--t-border-card)',
                }}
              >
                <div
                  className="px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1.5 border-b mb-1.5"
                  style={{ color: 'var(--t-text-muted)', borderColor: 'var(--t-border)' }}
                >
                  <Palette className="w-3.5 h-3.5" style={{ color: 'var(--t-accent)' }} />
                  <span>ជ្រើសរើសផ្ទៃ Theme</span>
                </div>
                <div className="space-y-1">
                  {THEME_LIST.map((t) => {
                    const isActive = themeMode === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          onChangeTheme(t.id);
                          setIsGearOpen(false);
                        }}
                        className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs transition-all"
                        style={{
                          backgroundColor: isActive ? 'var(--t-accent-soft)' : 'transparent',
                          color: isActive ? 'var(--t-accent)' : 'var(--t-text-secondary)',
                        }}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="flex items-center -space-x-1 shrink-0">
                            {t.swatches.slice(0, 3).map((hex, idx) => (
                              <span
                                key={idx}
                                className="w-3 h-3 rounded-full border border-white/50"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          <span className="font-semibold truncate">{t.labelKm}</span>
                        </div>
                        {isActive && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                <div
                  className="mt-1.5 pt-1.5 border-t"
                  style={{ borderColor: 'var(--t-border)' }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsGearOpen(false);
                      onOpenSettings();
                    }}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold theme-cta transition-all"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>បើកផ្ទាំងការកំណត់លម្អិត</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

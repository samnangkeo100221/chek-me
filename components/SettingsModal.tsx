'use client';

import React from 'react';
import { ThemeMode } from '@/lib/types';
import { THEME_LIST } from '@/lib/theme';
import { Check, Moon, Palette, Snowflake, Sparkles, Sun, X } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  themeMode: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
}

export function getThemeIcon(mode: ThemeMode, className = 'w-4 h-4') {
  switch (mode) {
    case 'light':
      return <Snowflake className={className} />;
    case 'classic':
      return <Sun className={className} />;
    case 'dark':
      return <Moon className={className} />;
    case 'aura':
      return <Sparkles className={className} />;
  }
}

export default function SettingsModal({
  isOpen,
  onClose,
  themeMode,
  onChangeTheme,
}: SettingsModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-150"
      style={{ backgroundColor: 'var(--t-modal-backdrop)' }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-2xl rounded-2xl border p-5 sm:p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto theme-card"
        style={{
          backgroundColor: 'var(--t-surface-card)',
          borderColor: 'var(--t-border-card)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between pb-3 border-b"
          style={{ borderColor: 'var(--t-border)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center theme-crest"
            >
              <Palette className="w-4 h-4" />
            </div>
            <div>
              <h2
                className="text-base font-bold"
                style={{ color: 'var(--t-text-primary)' }}
              >
                ការកំណត់រចនាប័ទ្មពណ៌ (Theme Settings)
              </h2>
              <p className="text-xs" style={{ color: 'var(--t-text-muted)' }}>
                ជ្រើសរើសផ្ទៃបង្ហាញ ៤ ប្រភេទ ដោយរក្សាទុកស្វ័យប្រវត្តិក្នុងឧបករណ៍នេះ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg transition-colors hover:opacity-80"
            style={{ color: 'var(--t-text-muted)' }}
            aria-label="បិទ"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Theme Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {THEME_LIST.map((t) => {
            const isSelected = themeMode === t.id;
            const [bgSwatch, cardSwatch, primarySwatch, secondarySwatch] = t.swatches;

            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTheme(t.id)}
                className="group relative rounded-2xl border p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5"
                style={{
                  backgroundColor: isSelected ? 'var(--t-accent-soft)' : 'var(--t-surface-nested)',
                  borderColor: isSelected ? 'var(--t-accent)' : 'var(--t-border-strong)',
                  boxShadow: isSelected ? 'var(--t-focus-ring)' : 'none',
                }}
              >
                {/* Live Miniature Preview Bar */}
                <div
                  className="h-20 rounded-xl border mb-3 p-2.5 flex flex-col justify-between overflow-hidden"
                  style={{
                    backgroundColor: bgSwatch,
                    borderColor: t.isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.10)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-5 h-5 rounded-md flex items-center justify-center"
                        style={{ backgroundColor: primarySwatch, color: t.id === 'dark' ? '#0b0e14' : '#ffffff' }}
                      >
                        {getThemeIcon(t.id, 'w-3 h-3')}
                      </span>
                      <span
                        className="h-2 w-14 rounded-full"
                        style={{ backgroundColor: t.isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.22)' }}
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      {t.swatches.map((color, i) => (
                        <span
                          key={i}
                          className="w-2.5 h-2.5 rounded-full border border-white/40"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <div
                      className="h-7 rounded-md border"
                      style={{
                        backgroundColor: cardSwatch,
                        borderColor: t.isDark ? 'rgba(255,255,255,0.10)' : 'rgba(15,23,42,0.08)',
                      }}
                    />
                    <div
                      className="h-7 rounded-md"
                      style={{ backgroundColor: primarySwatch }}
                    />
                    <div
                      className="h-7 rounded-md"
                      style={{ backgroundColor: secondarySwatch, opacity: 0.85 }}
                    />
                  </div>
                </div>

                {/* Title & description */}
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div
                      className="text-sm font-bold flex items-center gap-1.5"
                      style={{ color: 'var(--t-text-primary)' }}
                    >
                      <span>{t.labelKm}</span>
                    </div>
                    <div
                      className="text-[11px] font-medium"
                      style={{ color: 'var(--t-accent)' }}
                    >
                      {t.labelEn}
                    </div>
                  </div>
                  {isSelected && (
                    <span className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 theme-cta">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
                <p
                  className="text-[11px] mt-1.5 leading-relaxed"
                  style={{ color: 'var(--t-text-muted)' }}
                >
                  {t.descriptionKm}
                </p>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between pt-3 border-t text-xs"
          style={{ borderColor: 'var(--t-border)' }}
        >
          <span style={{ color: 'var(--t-text-muted)' }}>
            រក្សាទុកក្រដាសបោះពុម្ពពណ៌សស្អាត (Print-Clean White Paper) ជានិច្ច
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold theme-cta transition-all"
          >
            រួចរាល់
          </button>
        </div>
      </div>
    </div>
  );
}

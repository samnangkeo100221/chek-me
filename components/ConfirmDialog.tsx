'use client';

import React from 'react';
import { AlertTriangle, Check, PlusCircle, Trash2, X } from 'lucide-react';

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  warningText?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  warningText,
  confirmLabel = 'បញ្ជាក់',
  cancelLabel = 'បោះបង់',
  variant = 'primary',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!isOpen) return null;

  const isDanger = variant === 'danger';
  const isWarning = variant === 'warning';

  const iconBgStyle: React.CSSProperties = isDanger
    ? {
        backgroundColor: 'var(--t-rose-soft)',
        borderColor: 'var(--t-rose-border)',
        color: 'var(--t-rose-text)',
      }
    : isWarning
    ? {
        backgroundColor: 'var(--t-amber-soft)',
        borderColor: 'var(--t-amber-border)',
        color: 'var(--t-amber-text)',
      }
    : {
        backgroundColor: 'var(--t-accent-soft)',
        borderColor: 'var(--t-accent-soft-border)',
        color: 'var(--t-accent)',
      };

  const confirmBtnStyle: React.CSSProperties = isDanger
    ? {
        background: 'linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)',
        border: '1px solid #fb7185',
        color: '#ffffff',
        boxShadow: '0 6px 16px -4px rgba(225, 29, 72, 0.38)',
      }
    : {};

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-150"
      style={{ backgroundColor: 'var(--t-modal-backdrop)' }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-4 theme-card"
        style={{
          backgroundColor: 'var(--t-surface-card)',
          borderColor: 'var(--t-border-card)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
              style={iconBgStyle}
            >
              {isDanger ? (
                <Trash2 className="w-5 h-5" />
              ) : isWarning ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <PlusCircle className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3
                className="text-sm sm:text-base font-bold"
                style={{ color: 'var(--t-text-primary)' }}
              >
                {title}
              </h3>
              <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--t-text-muted)' }}>
                {message}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg transition-colors hover:opacity-80"
            style={{ color: 'var(--t-text-muted)' }}
            aria-label="បិទ"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {warningText && (
          <div
            className="p-3 rounded-xl border text-xs leading-relaxed flex items-start gap-2"
            style={{
              backgroundColor: isDanger ? 'var(--t-rose-soft)' : 'var(--t-amber-soft)',
              borderColor: isDanger ? 'var(--t-rose-border)' : 'var(--t-amber-border)',
              color: isDanger ? 'var(--t-rose-text)' : 'var(--t-amber-text)',
            }}
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{warningText}</span>
          </div>
        )}

        <div
          className="flex items-center gap-2.5 pt-3 border-t"
          style={{ borderColor: 'var(--t-border)' }}
        >
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all hover:opacity-85"
            style={{
              backgroundColor: 'var(--t-surface-nested)',
              borderColor: 'var(--t-border-strong)',
              color: 'var(--t-text-secondary)',
            }}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all hover:brightness-105 ${
              isDanger ? '' : 'theme-cta'
            }`}
            style={confirmBtnStyle}
          >
            {isDanger ? <Trash2 className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

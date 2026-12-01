"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Store, Inbox, CheckCircle2, AlertCircle, Info } from "lucide-react";

export function Modal({ open, onClose, title, subtitle, children, width = 620, className = "" }: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode; width?: number; className?: string }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`modal-panel ${className}`}
            style={{ width: `min(${width}px, calc(100vw - 32px))` }}
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            onKeyDown={(event) => { if (event.key === "Escape") onClose(); }}
          >
            <header className="modal-header">
              <div className="modal-heading"><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
              <button type="button" className="icon-button subtle" onClick={onClose} aria-label="إغلاق"><X size={19} /></button>
            </header>
            <div className="modal-body">{children}</div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function StoreLogo({ src, size = 52, light = false }: { src?: string; size?: number; light?: boolean }) {
  const logoSrc = src || "/app-logo.png";
  if (logoSrc) return <img src={logoSrc} alt="شعار CASH ME" className="store-logo-image" style={{ width: size, height: size }} />;
  return (
    <span className={`store-logo ${light ? "light" : ""}`} style={{ width: size, height: size }} aria-label="شعار CASH ME">
      <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true">
        <path d="M16 15h32a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6V21a6 6 0 0 1 6-6Z" fill="currentColor" opacity=".16" />
        <path d="M19 10h26v29H19z" fill="currentColor" opacity=".92" />
        <path d="M24 17h16M24 23h16M24 29h10" stroke="white" strokeWidth="3" strokeLinecap="round" />
        <path d="M12 38h40l4 14H8l4-14Z" fill="currentColor" />
        <path d="M19 44h26" stroke="white" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 5" />
      </svg>
    </span>
  );
}

export function EmptyState({ title = "لا توجد بيانات للعرض", text = "جرّب تغيير البحث أو أضف سجلاً جديداً" }: { title?: string; text?: string }) {
  return <div className="empty-state"><Inbox size={34} /><strong>{title}</strong><span>{text}</span></div>;
}

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return <span className="brand-mark"><img src="/app-logo.png" alt="" width={compact ? 20 : 24} height={compact ? 20 : 24} className="brand-mark-logo" /><b>Cash-Me</b>{!compact && <small>كاش مي</small>}</span>;
}

export type ToastItem = { id: number; message: string; tone: "success" | "error" | "info" };

export function Toasts({ items }: { items: ToastItem[] }) {
  return <div className="toast-stack" aria-live="polite"><AnimatePresence>{items.map((toast) => <motion.div key={toast.id} className={`toast ${toast.tone}`} initial={{ opacity: 0, x: -24, scale: .96 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: -16 }} layout>{toast.tone === "success" ? <CheckCircle2 size={19} /> : toast.tone === "error" ? <AlertCircle size={19} /> : <Info size={19} />}<span>{toast.message}</span></motion.div>)}</AnimatePresence></div>;
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return <label className="toggle-row"><span>{label}</span><button type="button" role="switch" aria-checked={checked} className={`toggle ${checked ? "on" : ""}`} onClick={() => onChange(!checked)}><i /></button></label>;
}

export function Money({ value, sign = true }: { value: number; sign?: boolean }) {
  return <span className="money" dir="ltr">{value.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{sign ? " ج.م" : ""}</span>;
}

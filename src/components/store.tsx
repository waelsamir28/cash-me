"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { defaultSettings, seedCategories, seedInvoices, seedParties, seedProducts, seedUsers } from "@/lib/seed";
import type { AppSettings, BootstrapData, Invoice, InvoiceLine, PosUser, Screen } from "@/lib/types";
import type { ToastItem } from "./ui";

type ModalState = { type: string; data?: unknown } | null;

type PosContextValue = BootstrapData & {
  hydrated: boolean;
  phase: "splash" | "tour" | "splash2" | "login" | "app";
  screen: Screen;
  currentUser: PosUser;
  modal: ModalState;
  toasts: ToastItem[];
  saving: boolean;
  online: boolean;
  sound: boolean;
  setSound: (value: boolean) => void;
  navigate: (screen: Screen) => void;
  openModal: (type: string, data?: unknown) => void;
  closeModal: () => void;
  updateSettings: (patch: Partial<AppSettings> | ((current: AppSettings) => AppSettings)) => void;
  notify: (message: string, tone?: ToastItem["tone"]) => void;
  mutate: (action: string, payload: Record<string, unknown>) => Promise<unknown>;
  saveInvoice: (invoice: Omit<Invoice, "id" | "number" | "createdAt">) => Promise<Invoice>;
  refresh: () => Promise<void>;
  login: (username: string, password: string) => boolean;
  logout: () => void;
  beep: (frequency?: number) => void;
  smartDraft: { lines: InvoiceLine[]; partyId: string } | null;
  prepareSmartPurchase: (lines: InvoiceLine[], partyId: string) => void;
  clearSmartDraft: () => void;
  finishOnboarding: () => void;
};

const PosContext = createContext<PosContextValue | null>(null);
const initialData: BootstrapData = { products: seedProducts, categories: seedCategories, parties: seedParties, users: seedUsers, invoices: [], records: [], settings: defaultSettings };

export function PosProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<BootstrapData>(initialData);
  const dataRef = useRef(data);
  dataRef.current = data;
  const [hydrated, setHydrated] = useState(false);
  const [phase, setPhase] = useState<"splash" | "tour" | "splash2" | "login" | "app">("splash");
  const [screen, setScreen] = useState<Screen>("home");
  const [currentUser, setCurrentUser] = useState<PosUser>(seedUsers[0]);
  const [modal, setModal] = useState<ModalState>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [online, setOnline] = useState(true);
  const [sound, setSound] = useState(true);
  const [smartDraft, setSmartDraft] = useState<{ lines: InvoiceLine[]; partyId: string } | null>(null);
  const toastId = useRef(0);
  const settingsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadedRef = useRef(false);
  const settingsTouchedRef = useRef(false);

  const notify = useCallback((message: string, tone: ToastItem["tone"] = "success") => {
    const id = ++toastId.current;
    setToasts((items) => [...items.slice(-2), { id, message, tone }]);
    setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), 3200);
  }, []);

  const beep = useCallback((frequency = 620) => {
    if (!sound || typeof window === "undefined") return;
    try {
      const Audio = window.AudioContext ?? (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const context = new Audio();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = frequency;
      oscillator.type = "sine";
      gain.gain.setValueAtTime(.035, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + .07);
      oscillator.connect(gain); gain.connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + .07);
      oscillator.onended = () => void context.close();
    } catch { /* Sound is optional when the browser blocks audio. */ }
  }, [sound]);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/bootstrap", { cache: "no-store" });
    const result = await response.json() as BootstrapData & { error?: string };
    if (!response.ok) throw new Error(result.error ?? "تعذر تحميل البيانات");
    setData(result);
    loadedRef.current = true;
    setHydrated(true);
  }, []);

  useEffect(() => {
    refresh().catch((error: Error) => { notify(error.message, "error"); setHydrated(true); });
    const timer = setTimeout(() => {
      setPhase((current) => {
        if (current !== "splash") return current;
        if (localStorage.getItem("cashyou-onboarding-complete") !== "true") return "tour";
        return dataRef.current.settings.login.enabled ? "login" : "app";
      });
    }, 1800);
    return () => clearTimeout(timer);
  }, [refresh, notify]);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    setOnline(navigator.onLine);
    window.addEventListener("online", onOnline); window.addEventListener("offline", onOffline);
    const savedSound = localStorage.getItem("cashyou-sound");
    if (savedSound !== null) setSound(savedSound === "true");
    return () => { window.removeEventListener("online", onOnline); window.removeEventListener("offline", onOffline); };
  }, []);

  useEffect(() => {
    if (phase === "app" && loadedRef.current && data.settings.login.enabled && !settingsTouchedRef.current) setPhase("login");
  }, [data.settings.login.enabled, phase]);

  const updateSettings = useCallback((patch: Partial<AppSettings> | ((current: AppSettings) => AppSettings)) => {
    settingsTouchedRef.current = true;
    setData((current) => ({ ...current, settings: typeof patch === "function" ? patch(current.settings) : { ...current.settings, ...patch } }));
  }, []);

  useEffect(() => {
    if (!hydrated || !loadedRef.current) return;
    localStorage.setItem("cashyou-settings", JSON.stringify(data.settings));
    if (settingsTimer.current) clearTimeout(settingsTimer.current);
    settingsTimer.current = setTimeout(() => {
      fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data.settings) }).catch(() => notify("تعذر حفظ الإعدادات على الخادم", "error"));
    }, 450);
    return () => { if (settingsTimer.current) clearTimeout(settingsTimer.current); };
  }, [data.settings, hydrated, notify]);

  useEffect(() => { localStorage.setItem("cashyou-sound", String(sound)); }, [sound]);

  const navigate = useCallback((target: Screen) => {
    setScreen(target); setModal(null); beep(520);
  }, [beep]);

  const openModal = useCallback((type: string, modalData?: unknown) => { setModal({ type, data: modalData }); beep(700); }, [beep]);
  const closeModal = useCallback(() => setModal(null), []);

  const mutate = useCallback(async (action: string, payload: Record<string, unknown>) => {
    setSaving(true);
    try {
      const response = await fetch("/api/mutate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, payload }) });
      const result = await response.json() as { error?: string; item?: unknown };
      if (!response.ok) throw new Error(result.error ?? "تعذر تنفيذ العملية");
      await refresh();
      return result.item;
    } finally { setSaving(false); }
  }, [refresh]);

  const saveInvoice = useCallback(async (invoice: Omit<Invoice, "id" | "number" | "createdAt">) => {
    setSaving(true);
    try {
      const response = await fetch("/api/invoices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(invoice) });
      const result = await response.json() as { error?: string; invoice?: Invoice };
      if (!response.ok || !result.invoice) throw new Error(result.error ?? "تعذر حفظ الفاتورة");
      await refresh();
      beep(880);
      notify(`تم حفظ الفاتورة رقم ${result.invoice.number} بنجاح`);
      return result.invoice;
    } finally { setSaving(false); }
  }, [refresh, beep, notify]);

  const login = useCallback((username: string, password: string) => {
    const user = data.users.find((item) => item.active && item.username === username.trim() && item.password === password);
    const configured = data.settings.login.username === username.trim() && data.settings.login.password === password;
    if (user) { setCurrentUser(user); setPhase("app"); setScreen("home"); beep(780); return true; }
    if (configured) { setCurrentUser(data.users[0] ?? seedUsers[0]); setPhase("app"); setScreen("home"); beep(780); return true; }
    return false;
  }, [data.users, data.settings.login, beep]);

  const logout = useCallback(() => { setScreen("home"); setPhase(data.settings.login.enabled ? "login" : "app"); }, [data.settings.login.enabled]);
  const finishOnboarding = useCallback(() => {
    localStorage.setItem("cashyou-onboarding-complete", "true");
    setPhase("splash2");
    window.setTimeout(() => setPhase("login"), 1500);
  }, []);
  const prepareSmartPurchase = useCallback((lines: InvoiceLine[], partyId: string) => { setSmartDraft({ lines, partyId }); setScreen("purchase"); setModal(null); }, []);
  const clearSmartDraft = useCallback(() => setSmartDraft(null), []);
  const value = useMemo<PosContextValue>(() => ({ ...data, hydrated, phase, screen, currentUser, modal, toasts, saving, online, sound, setSound, navigate, openModal, closeModal, updateSettings, notify, mutate, saveInvoice, refresh, login, logout, beep, smartDraft, prepareSmartPurchase, clearSmartDraft, finishOnboarding }), [data, hydrated, phase, screen, currentUser, modal, toasts, saving, online, sound, navigate, openModal, closeModal, updateSettings, notify, mutate, saveInvoice, refresh, login, logout, beep, smartDraft, prepareSmartPurchase, clearSmartDraft, finishOnboarding]);
  return <PosContext.Provider value={value}>{children}</PosContext.Provider>;
}

export function usePos() {
  const value = useContext(PosContext);
  if (!value) throw new Error("usePos must be used inside PosProvider");
  return value;
}

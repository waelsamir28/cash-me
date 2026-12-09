"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { defaultSettings, seedCategories, seedInvoices, seedParties, seedProducts, seedUsers } from "@/lib/seed";
import type { AppSettings, BootstrapData, Invoice, InvoiceLine, InvoiceType, PosUser, Screen } from "@/lib/types";
import type { ToastItem } from "./ui";

type ModalState = { type: string; data?: unknown } | null;

type PosContextValue = BootstrapData & {
  hydrated: boolean;
  phase: "splash" | "login" | "app";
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
  openUrl: (url: string) => void;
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
  /** مسودة بيع جاهزة للتحميل (تحويل عرض سعر لفاتورة بيع) */
  saleDraft: { lines: InvoiceLine[]; partyId: string; paymentMethod: string } | null;
  prepareSaleDraft: (lines: InvoiceLine[], partyId: string, paymentMethod: string) => void;
  clearSaleDraft: () => void;
  saveHold: (hold: { id?: string; docType: InvoiceType; partyId: string; partyName: string; paymentMethod: string; paymentType: "نقدي" | "آجل"; items: InvoiceLine[]; net: number; userName: string }) => Promise<unknown>;
  deleteHold: (id: string) => Promise<unknown>;
  /** مسح كل بيانات البرنامج مع إبقاء الإعدادات والترخيص */
  clearAllData: () => Promise<void>;
  /** القفل التلقائي بعد فترة خمول */
  locked: boolean;
  lock: () => void;
  unlock: (code: string) => boolean;
  touchActivity: () => void;
};

const PosContext = createContext<PosContextValue | null>(null);
/** المالك هو من أنشأ حسابه من شاشة «إنشاء حساب المالك» (أول تشغيل). */
export function isOwner(users: { role: string }[]) {
  return users.some((user) => user.role === "owner");
}

/** دمج الإعدادات المحفوظة مع الافتراضية حتى لا تضيع الحقول الجديدة بعد التحديث. */
export function mergeSettings(saved?: Partial<AppSettings> | null): AppSettings {
  if (!saved) return defaultSettings;
  // ترحيل: زر «تفعيل البرنامج» لازم يكون موجوداً في القائمتين (العائمة والجانبية) حتى للتثبيتات القديمة.
  const savedMenuItems = saved.menu?.items ?? defaultSettings.menu.items;
  const menuItems = savedMenuItems.some((item) => item.id === "activation") ? savedMenuItems : [...savedMenuItems, { id: "activation", visible: true }];
  const savedRail = saved.appearance?.railItems?.length ? saved.appearance.railItems : defaultSettings.appearance.railItems;
  const railItems = savedRail.some((item) => item.id === "activation") ? savedRail : [...savedRail, { id: "activation", visible: true }];
  const savedLicense: Partial<AppSettings["license"]> = saved.license ?? {};
  const licenseStatus = savedLicense.status ?? defaultSettings.license.status;
  return {
    ...defaultSettings,
    ...saved,
    appearance: { ...defaultSettings.appearance, ...(saved.appearance ?? {}), railItems },
    invoice: { ...defaultSettings.invoice, ...(saved.invoice ?? {}) },
    cards: { ...defaultSettings.cards, ...(saved.cards ?? {}), order: saved.cards?.order?.length ? saved.cards.order : defaultSettings.cards.order },
    saleTheme: { ...defaultSettings.saleTheme, ...(saved.saleTheme ?? {}) },
    autoBackup: { ...defaultSettings.autoBackup, ...(saved.autoBackup ?? {}) },
    keys: { ...defaultSettings.keys, ...(saved.keys ?? {}) },
    security: { ...defaultSettings.security, ...(saved.security ?? {}), pins: { ...defaultSettings.security.pins, ...(saved.security?.pins ?? {}) } },
    store: { ...defaultSettings.store, ...(saved.store ?? {}), banner: { ...defaultSettings.store.banner, ...(saved.store?.banner ?? {}) } },
    menu: { ...defaultSettings.menu, ...(saved.menu ?? {}), items: menuItems },
    visibility: { ...defaultSettings.visibility, ...(saved.visibility ?? {}) },
    login: { ...defaultSettings.login, ...(saved.login ?? {}) },
    animations: { ...defaultSettings.animations, ...(saved.animations ?? {}) },
    license: { ...defaultSettings.license, ...savedLicense, trialStartedAt: savedLicense.trialStartedAt || (licenseStatus === "trial" ? new Date().toISOString() : "") },
  };
}

const initialData: BootstrapData = { products: seedProducts, categories: seedCategories, parties: seedParties, users: seedUsers, invoices: [], records: [], holds: [], settings: defaultSettings };

export function PosProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<BootstrapData>(initialData);
  const dataRef = useRef(data);
  dataRef.current = data;
  const [hydrated, setHydrated] = useState(false);
  const [phase, setPhase] = useState<"splash" | "login" | "app">("splash");
  const [screen, setScreen] = useState<Screen>("home");
  const [currentUser, setCurrentUser] = useState<PosUser>(seedUsers[0]);
  const userRef = useRef(currentUser);
  userRef.current = currentUser;
  const [modal, setModal] = useState<ModalState>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [online, setOnline] = useState(true);
  const [sound, setSound] = useState(true);
  const [smartDraft, setSmartDraft] = useState<{ lines: InvoiceLine[]; partyId: string } | null>(null);
  const [saleDraft, setSaleDraft] = useState<{ lines: InvoiceLine[]; partyId: string; paymentMethod: string } | null>(null);
  const [locked, setLocked] = useState(false);
  const lastActivityRef = useRef(Date.now());
  const touchActivity = useCallback(() => { lastActivityRef.current = Date.now(); }, []);
  const lock = useCallback(() => { setLocked(true); }, []);
  const unlock = useCallback((code: string) => {
    const user = userRef.current;
    if (!user) return false;
    const pin = dataRef.current.settings.security?.pins?.[user.id];
    const expected = pin && pin.length ? pin : user.password;
    if (code === expected) { setLocked(false); lastActivityRef.current = Date.now(); return true; }
    return false;
  }, []);
  const toastId = useRef(0);
  const settingsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadedRef = useRef(false);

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
    setData({ ...result, settings: mergeSettings(result.settings) });
    loadedRef.current = true;
    setHydrated(true);
  }, []);

  useEffect(() => {
    refresh().catch((error: Error) => { notify(error.message, "error"); setHydrated(true); });
    const started = Date.now();
    const timer = setTimeout(() => {
      setPhase((current) => current === "splash" ? "login" : current);
    }, Math.max(0, 2000 - (Date.now() - started)));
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

  const updateSettings = useCallback((patch: Partial<AppSettings> | ((current: AppSettings) => AppSettings)) => {
    setData((current) => ({ ...current, settings: typeof patch === "function" ? patch(current.settings) : { ...current.settings, ...patch } }));
  }, []);

  useEffect(() => {
    if (!hydrated || !loadedRef.current) return;
    if (settingsTimer.current) clearTimeout(settingsTimer.current);
    settingsTimer.current = setTimeout(() => {
      fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data.settings) }).then((response) => { if (!response.ok) throw new Error("settings save failed"); }).catch(() => notify("تعذر حفظ الإعدادات على الخادم", "error"));
    }, 450);
    return () => { if (settingsTimer.current) clearTimeout(settingsTimer.current); };
  }, [data.settings, hydrated, notify]);

  useEffect(() => { localStorage.setItem("cashyou-sound", String(sound)); }, [sound]);

  const navigate = useCallback((target: Screen) => {
    setScreen(target); setModal(null); beep(520);
  }, [beep]);

  const openModal = useCallback((type: string, modalData?: unknown) => { setModal({ type, data: modalData }); beep(700); }, [beep]);
  /** يفتح الروابط الخارجية (مثل رابط كاميرا الموبايل) خارج النافذة. */
  const openUrl = useCallback((url: string) => {
    const bridge = (window as unknown as { cashmeDesktop?: { openPhoneScan?: () => Promise<boolean> } }).cashmeDesktop;
    if (bridge?.openPhoneScan) void bridge.openPhoneScan();
    else window.open(url, "_blank", "noopener,noreferrer");
  }, []);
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
      notify(result.invoice.type === "quote" ? `تم حفظ عرض السعر رقم ${result.invoice.number} بنجاح` : `تم حفظ الفاتورة رقم ${result.invoice.number} بنجاح`);
      return result.invoice;
    } finally { setSaving(false); }
  }, [refresh, beep, notify]);

  const login = useCallback((username: string, password: string) => {
    // تنظيف المدخلات: مسافات زائدة، حروف عربية/إنجليزية مختلطة، أو حالة أحرف مختلفة
    // كانت سبباً في رفض بيانات صحيحة. المقارنة الآن غير حساسة لحالة الأحرف.
    const clean = (value?: string) =>
      String(value ?? "")
        .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "")
        .replace(/\u00a0/g, " ")
        .trim();
    const user0 = clean(username).toLowerCase();
    const pass = clean(password);
    const sameUser = (value?: string) => clean(value).toLowerCase() === user0;
    const user = data.users.find((item) => item.active && sameUser(item.username) && clean(item.password) === pass);
    const configured = sameUser(data.settings.login.username) && clean(data.settings.login.password) === pass;
    if (user) { setCurrentUser(user); setPhase("app"); setScreen("home"); setLocked(false); lastActivityRef.current = Date.now(); beep(780); return true; }
    if (configured) {
      const matched = data.users.find((item) => item.active && sameUser(item.username)) ?? data.users[0] ?? seedUsers[0];
      setCurrentUser(matched); setPhase("app"); setScreen("home"); setLocked(false); lastActivityRef.current = Date.now(); beep(780); return true;
    }
    return false;
  }, [data.users, data.settings.login, beep]);

  const logout = useCallback(() => {
    setScreen("home");
    setPhase("login");
    setLocked(false);
    notify("تم قفل الجلسة — سجّل الدخول مرة أخرى", "info");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notify]);
  const prepareSmartPurchase = useCallback((lines: InvoiceLine[], partyId: string) => { setSmartDraft({ lines, partyId }); setScreen("purchase"); setModal(null); }, []);
  const clearSmartDraft = useCallback(() => setSmartDraft(null), []);
  const prepareSaleDraft = useCallback((lines: InvoiceLine[], partyId: string, paymentMethod: string) => { setSaleDraft({ lines, partyId, paymentMethod }); setScreen("sale"); setModal(null); }, []);
  const clearSaleDraft = useCallback(() => setSaleDraft(null), []);
  const saveHold = useCallback(async (hold: { id?: string; docType: InvoiceType; partyId: string; partyName: string; paymentMethod: string; paymentType: "نقدي" | "آجل"; items: InvoiceLine[]; net: number; userName: string }) => {
    const response = await fetch("/api/holds", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(hold) });
    const result = await response.json() as { error?: string };
    if (!response.ok) throw new Error(result.error ?? "تعذر حفظ الفاتورة المعلقة");
    await refresh();
    return result;
  }, [refresh]);
  const deleteHold = useCallback(async (holdId: string) => {
    const response = await fetch(`/api/holds?id=${encodeURIComponent(holdId)}`, { method: "DELETE" });
    if (!response.ok) throw new Error("تعذر حذف الفاتورة المعلقة");
    await refresh();
  }, [refresh]);

  /** مسح كل البيانات من البرنامج (الأصناف، العملاء، الفواتير، المستخدمين...) مع إبقاء الإعدادات والترخيص. */
  const clearAllData = useCallback(async () => {
    const response = await fetch("/api/clear-all", { method: "DELETE" });
    const result = await response.json() as { error?: string };
    if (!response.ok) throw new Error(result.error ?? "تعذر مسح البيانات");
    await refresh();
    notify("تم تفريغ كل البيانات — الأصناف والفواتير والعملاء والمستخدمين والمحذوفات", "success");
  }, [refresh, notify]);
  useEffect(() => {
    if (!currentUser || locked) return;
    const activity = () => { lastActivityRef.current = Date.now(); };
    const events: Array<keyof WindowEventMap> = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"];
    events.forEach((event) => window.addEventListener(event, activity, { passive: true }));
    const timer = window.setInterval(() => {
      const minutes = dataRef.current.settings.security?.autoLockMinutes ?? 0;
      if (minutes > 0 && Date.now() - lastActivityRef.current >= minutes * 60000) setLocked(true);
    }, 5000);
    return () => { events.forEach((event) => window.removeEventListener(event, activity)); window.clearInterval(timer); };
  }, [currentUser, locked]);

  const value = useMemo<PosContextValue>(() => ({ ...data, hydrated, phase, screen, currentUser, modal, toasts, saving, online, sound, setSound, navigate, openModal, openUrl, closeModal, updateSettings, notify, mutate, saveInvoice, refresh, login, logout, beep, smartDraft, prepareSmartPurchase, clearSmartDraft, saleDraft, prepareSaleDraft, clearSaleDraft, saveHold, deleteHold, clearAllData, locked, lock, unlock, touchActivity }), [data, hydrated, phase, screen, currentUser, modal, toasts, saving, online, sound, navigate, openModal, openUrl, closeModal, updateSettings, notify, mutate, saveInvoice, refresh, login, logout, beep, smartDraft, prepareSmartPurchase, clearSmartDraft, saleDraft, prepareSaleDraft, clearSaleDraft, saveHold, deleteHold, clearAllData, locked, lock, unlock, touchActivity]);
  return <PosContext.Provider value={value}>{children}</PosContext.Provider>;
}

export function usePos() {
  const value = useContext(PosContext);
  if (!value) throw new Error("usePos must be used inside PosProvider");
  return value;
}

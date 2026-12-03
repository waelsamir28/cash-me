"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform, type Variants } from "framer-motion";
import { Maximize2, Minimize2, Minus, Square, X, Volume2, VolumeX, Search, Settings2, Wifi, BadgeCheck, LogIn, LockKeyhole, UserRound, ImagePlus, Palette, Trash2, Sparkles, ChevronLeft, UserPlus, ShieldCheck } from "lucide-react";
import { isOwner, usePos } from "./store";
import { AppIcon } from "./AppIcon";
import { BrandMark, StoreLogo } from "./ui";
import { groups, menuLabels, modules } from "@/lib/modules";
import type { Screen } from "@/lib/types";

const screenVariants: Record<string, Variants> = {
  fade: { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } },
  slideRight: { initial: { opacity: 0, x: 60 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -35 } },
  slideLeft: { initial: { opacity: 0, x: -60 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: 35 } },
  zoom: { initial: { opacity: 0, scale: .94 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 1.02 } },
  flip: { initial: { opacity: 0, rotateY: -12, transformPerspective: 1000 }, animate: { opacity: 1, rotateY: 0 }, exit: { opacity: 0, rotateY: 8 } },
  slideUp: { initial: { opacity: 0, y: 45 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -20 } },
};

const menuVariants: Record<string, Variants> = {
  dropdown: { initial: { opacity: 0, y: -14, scaleY: .85 }, animate: { opacity: 1, y: 0, scaleY: 1 }, exit: { opacity: 0, y: -8, scaleY: .9 } },
  fadeExpand: { initial: { opacity: 0, scale: .88 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: .94 } },
  slideIn: { initial: { opacity: 0, x: 45 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: 30 } },
  bounce: { initial: { opacity: 0, y: -25 }, animate: { opacity: 1, y: 0, transition: { type: "spring", bounce: .55 } }, exit: { opacity: 0, y: -12 } },
  scale: { initial: { opacity: 0, scaleX: .35, scaleY: .8 }, animate: { opacity: 1, scaleX: 1, scaleY: 1 }, exit: { opacity: 0, scaleX: .5 } },
  unfold: { initial: { opacity: 0, rotateX: -65, transformPerspective: 700 }, animate: { opacity: 1, rotateX: 0 }, exit: { opacity: 0, rotateX: -35 } },
};

export function ScreenMotion({ screen, children }: { screen: Screen; children: React.ReactNode }) {
  const { settings } = usePos();
  const variants = screenVariants[settings.animations.screen] ?? screenVariants.fade;
  return <motion.div key={screen} className="screen-motion" variants={variants} initial="initial" animate="animate" exit="exit" transition={{ duration: .28, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>;
}

export function SplashScreen() {
  const { settings } = usePos();
  return (
    <motion.main className="splash-screen" exit={{ opacity: 0, scale: 1.02 }} transition={{ duration: .35 }}>
      <div className="splash-grid" /><div className="splash-orb one" /><div className="splash-orb two" />
      <section className="splash-content">
        <motion.div className="splash-logo-wrap" animate={{ y: [-9, 9, -9] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}>
          <div className="splash-logo-ring"><img src="/logo-glossy.png" alt="CASH ME" className="splash-logo-img" /></div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .15 }} className="splash-title">
          <img src="/app-logo.png" alt="" className="splash-word" /><h1>CASH ME</h1><p>نظام إدارة المبيعات ونقاط البيع</p>
        </motion.div>
        <div className="splash-progress"><motion.i initial={{ width: "3%" }} animate={{ width: "100%" }} transition={{ duration: 1.8, ease: "easeInOut" }} /></div>
        <small>جاري تجهيز مساحة العمل...</small>
      </section>
      <footer className="splash-footer"><span>تصميم وتنفيذ م/وائل الجمال</span><i /> <bdi>01222355769</bdi></footer>
    </motion.main>
  );
}

export function LoginScreen() {
  const { settings, login, updateSettings, users, notify, mutate } = usePos();
  const needsOwner = !isOwner(users);
  const [mode, setMode] = useState<"register" | "login">(needsOwner ? "register" : "login");
  const [name, setName] = useState("");
  const [username, setUsername] = useState(needsOwner ? "" : settings.login.username);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submitLogin = (event: FormEvent) => {
    event.preventDefault();
    if (login(username, password)) return;
    // رسالة توضّح السبب الحقيقي بدل رسالة عامة
    const clean = (value?: string) => String(value ?? "").replace(/[\u200e\u200f]/g, "").trim().toLowerCase();
    const found = users.find((user) => clean(user.username) === clean(username));
    if (!found) setError("اسم المستخدم غير موجود — تأكد من كتابته بنفس الحروف (كبيرة/صغيرة لا تفرق)");
    else if (found.active === false) setError("هذا المستخدم موقوف — فعّله من شاشة «المستخدمون» ثم حاول مرة أخرى");
    else setError("كلمة المرور غير صحيحة — تأكد من لغة الكيبورد (عربي/إنجليزي) وحاول مرة أخرى");
  };

  const submitRegister = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (name.trim().length < 3) return setError("اكتب اسم المالك (3 أحرف على الأقل)");
    if (username.trim().length < 3) return setError("اسم المستخدم 3 أحرف على الأقل");
    if (password.length < 4) return setError("كلمة المرور 4 أحرف على الأقل");
    if (password !== confirm) return setError("كلمتا المرور غير متطابقتين");
    if (users.some((user) => user.username.toLowerCase() === username.trim().toLowerCase())) return setError("اسم المستخدم مستخدم بالفعل");
    setBusy(true);
    try {
      await mutate("addUser", { name: name.trim(), username: username.trim(), password, role: "owner", active: true });
      updateSettings({ login: { ...settings.login, enabled: true, username: username.trim(), password } });
      login(username.trim(), password);
      notify("تم إنشاء حساب المالك وتسجيل الدخول");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "تعذر إنشاء الحساب");
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.main className="auth-screen" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <section className="auth-brand-panel">
        <div className="auth-art" aria-hidden="true" style={settings.appearance.loginBackground ? { backgroundImage: `url("${settings.appearance.loginBackground}")` } : undefined} />
        <img src="/images/auth-logo.png" alt="CASH ME" className="auth-logo" />
        <h2>أهلاً بك في CASH ME</h2>
        <p>نظام المبيعات ونقاط البيع الذي يعمل على جهازك بدون إنترنت، مع قاعدة بيانات محلية ونسخ احتياطي بضغطة.</p>
        <ul>
          <li>فاتورة بيع سريع وباركود وشاشة زبون</li>
          <li>مخزون وتقارير وأرباح لحظية</li>
          <li>نسخ احتياطي واستعادة في ثوانٍ</li>
        </ul>
        <footer>تنفيذ م/ وائل الجمال — <bdi>01222355769</bdi></footer>
      </section>

      <section className="auth-form-panel">
        <div className="auth-tabs">
          <button type="button" className={mode === "register" ? "active" : ""} onClick={() => { setMode("register"); setError(""); }} disabled={!needsOwner && mode === "login" ? false : false}><UserPlus size={16} />إنشاء مستخدم جديد</button>
          <button type="button" className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setError(""); }}><LogIn size={16} />تسجيل الدخول</button>
        </div>

        {mode === "register" ? (
          <form onSubmit={submitRegister} className="auth-form">
            <h1>{needsOwner ? "أنشئ حساب المالك الأول" : "إضافة مستخدم جديد"}</h1>
            <p>{needsOwner ? "هذا أول تشغيل للبرنامج — الحساب الأول يكون مالكاً بكل الصلاحيات." : "أضف مستخدماً جديداً وادخل به مباشرة."}</p>
            <label className="auth-field"><UserRound size={17} /><input value={name} onChange={(event) => setName(event.target.value)} placeholder="اسم المالك الكامل" autoFocus /></label>
            <label className="auth-field"><ShieldCheck size={17} /><input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="اسم المستخدم (بالإنجليزية)" dir="ltr" /></label>
            <label className="auth-field"><LockKeyhole size={17} /><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="كلمة المرور" dir="ltr" /></label>
            <label className="auth-field"><LockKeyhole size={17} /><input type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder="تأكيد كلمة المرور" dir="ltr" /></label>
            {error && <div className="form-error">{error}</div>}
            <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? "جاري الإنشاء…" : "إنشاء الحساب والدخول"}<ChevronLeft size={17} /></button>
            <small className="auth-note">بعد الدخول يمكنك إضافة مستخدمين وصلاحياتهم من صفحة المستخدمين.</small>
          </form>
        ) : (
          <form onSubmit={submitLogin} className="auth-form">
            <h1>{settings.login.welcome}</h1>
            <p>سجّل الدخول للانتقال إلى الشاشة الرئيسية.</p>
            <label className="auth-field"><UserRound size={17} /><input value={username} onChange={(event) => { setUsername(event.target.value); setError(""); }} placeholder="اسم المستخدم" autoFocus /></label>
            <label className="auth-field"><LockKeyhole size={17} /><input type="password" value={password} onChange={(event) => { setPassword(event.target.value); setError(""); }} placeholder="كلمة المرور" dir="ltr" /></label>
            {error && <div className="form-error">{error}</div>}
            <button className="primary-button auth-submit" type="submit">دخول إلى النظام<ChevronLeft size={17} /></button>
            <small className="auth-note">نسيت كلمة المرور؟ تواصل مع الدعم الفني على 01222355769.</small>
          </form>
        )}
      </section>
    </motion.main>
  );
}

export function Header({ onMinimize }: { onMinimize: () => void }) {
  const { settings, navigate, screen, openModal, sound, setSound, online, notify, logout, updateSettings } = usePos();
  const [menuOpen, setMenuOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const variant = menuVariants[settings.animations.menu] ?? menuVariants.dropdown;
  useEffect(() => {
    const change = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
  const toggleFullscreen = async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
    catch { notify("المتصفح منع وضع ملء الشاشة", "error"); }
  };
  const go = (id: string) => {
    setMenuOpen(false);
    if (id === "database" || id === "activation") navigate(`module:${id}`);
    else navigate(id as Screen);
  };
  return (
    <header className="top-header">
      <div className="header-right">
        <button className={`header-home-button icon-only ${screen === "home" ? "active" : ""}`} onClick={() => navigate("home")} title="الرئيسية" aria-label="الرئيسية"><AppIcon name="home" size={19} /></button>
        {settings.visibility.globalSearch && <button className="header-icon-button search-button icon-only" onClick={() => openModal("search")} title="البحث الشامل" aria-label="البحث"><Search size={20} /></button>}
        <div className="menu-anchor" ref={menuRef}>
          <button type="button" className={`header-menu-button icon-only ${menuOpen ? "active" : ""}`} onClick={() => setMenuOpen((value) => !value)} title="القائمة" aria-label="القائمة"><AppIcon name="menu" size={19} /></button>
          <AnimatePresence>
            {menuOpen && <>
              <button className="menu-dismiss" aria-label="إغلاق القائمة" onClick={() => setMenuOpen(false)} />
              <motion.nav className="floating-menu" variants={variant} initial="initial" animate="animate" exit="exit" transition={{ duration: .23 }} style={{ background: settings.menu.backgroundColor, color: settings.menu.textColor, opacity: settings.menu.opacity / 100 }}>
                <div className="floating-menu-title"><span>التنقل الرئيسي</span><small>{settings.menu.items.filter((item) => item.visible).length} اختصاراً</small></div>
                <div className="floating-menu-items">
                  {settings.menu.items.filter((item) => item.visible).map((item) => {
                    const definition = menuLabels[item.id]; if (!definition) return null;
                    return <div className="floating-menu-row" key={item.id} style={{ color: settings.menu.textColor }}>
                      <button className="menu-item-main" style={{ background: settings.menu.buttonColor, color: settings.menu.textColor }} onClick={() => go(item.id)}>
                        <span className="menu-item-icon"><AppIcon name={definition.icon} size={17} /></span><span className="menu-item-text">{definition.title}</span><span className="menu-item-spacer" />
                      </button>
                      <button className="menu-gear" title="تخصيص القائمة" onClick={() => { setMenuOpen(false); navigate("settings"); window.setTimeout(() => window.dispatchEvent(new CustomEvent("settings-section", { detail: "menu" })), 80); }}><Settings2 size={12} /></button>
                    </div>;
                  })}
                </div>
              </motion.nav>
            </>}
          </AnimatePresence>
        </div>
        <button className={`header-icon-button icon-only rail-toggle ${settings.appearance.railEnabled === false ? "off" : ""}`} onClick={() => updateSettings({ appearance: { ...settings.appearance, railEnabled: settings.appearance.railEnabled === false } })} title={settings.appearance.railEnabled === false ? "إظهار الشريط الجانبي" : "إخفاء الشريط الجانبي"} aria-label="الشريط الجانبي"><AppIcon name={settings.appearance.railEnabled === false ? "railShow" : "railHide"} size={19} /></button>
      </div>
      <button type="button" className="header-center" onClick={() => navigate("home")} title="الرئيسية" aria-label="الرئيسية - CASH ME">
        <BrandMark />
      </button>
      <div className="header-left">
        {settings.visibility.windowControls && <div className="window-controls">
          <button onClick={onMinimize} title="تصغير"><Minus size={15} /></button>
          <button className="window-close" onClick={() => openModal("close", { logout })} title="إغلاق"><X size={15} /></button>
        </div>}
        {!online && <span className="offline-dot" title="غير متصل"><Wifi size={15} /></span>}
      </div>
    </header>
  );
}

/** شريط التنقّل الجانبي — الهيئة الجديدة (3.0) */
export function NavRail() {
  const { navigate, openModal, screen, settings, updateSettings } = usePos();
  const all: Array<{ id: string; label: string; icon: string; run: () => void; active?: boolean }> = [
    { id: "home", label: "الرئيسية", icon: "home", run: () => navigate("home"), active: screen === "home" },
    { id: "sale", label: "بيع", icon: "receipt", run: () => navigate("sale"), active: screen === "sale" },
    { id: "purchase", label: "مشتريات", icon: "shopping", run: () => navigate("purchase"), active: screen === "purchase" },
    { id: "products", label: "الأصناف", icon: "boxes", run: () => navigate("module:products"), active: false },
    { id: "parties", label: "العملاء", icon: "users", run: () => navigate("module:customers"), active: false },
    { id: "invoices", label: "الفواتير", icon: "files", run: () => navigate("invoices"), active: screen === "invoices" },
    { id: "reports", label: "التقارير", icon: "chart", run: () => navigate("reports"), active: screen === "reports" },
    { id: "users", label: "المستخدمون", icon: "shield", run: () => navigate("users"), active: screen === "users" },
  ];
  const railItems = settings.appearance.railItems ?? all.map((item) => ({ id: item.id, visible: true }));
  const railShowSearch = settings.appearance.railShowSearch !== false;
  const railShowSettings = settings.appearance.railShowSettings !== false;
  const order = new Map(railItems.map((item, index) => [item.id, index]));
  const items = all
    .filter((item) => railItems.find((entry) => entry.id === item.id)?.visible !== false)
    .sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99));
  const hide = () => updateSettings({ appearance: { ...settings.appearance, railEnabled: false } });
  return (
    <nav className="nav-rail" aria-label="التنقّل الرئيسي">
      <button className="nav-rail-logo" onClick={() => navigate("home")} title="CASH ME">
        <img src="/logo-glossy.png" alt="CASH ME" />
      </button>
      <div className="nav-rail-sep" />
      {items.map((item) => (
        <button key={item.id} className={`nav-rail-item ${item.active ? "active" : ""}`} onClick={item.run} title={item.label}>
          <AppIcon name={item.icon} size={20} />
          <span>{item.label}</span>
        </button>
      ))}
      <div className="nav-rail-spacer" />
      {railShowSearch && <button className="nav-rail-item" onClick={() => openModal("search")} title="بحث شامل"><AppIcon name="search" size={19} /><span>بحث</span></button>}
      {railShowSettings && <button className="nav-rail-item" onClick={() => navigate("settings")} title="الإعدادات"><AppIcon name="settings" size={19} /><span>إعدادات</span></button>}
      <button className="nav-rail-item nav-rail-hide" onClick={hide} title="إخفاء الشريط الجانبي"><AppIcon name="railHide" size={19} /><span>إخفاء</span></button>
    </nav>
  );
}

/** يفتح الجولة التعريفية (صور البرنامج) داخل نسخة الويندوز في أي وقت. */
function TourButton() {
  const { notify, settings } = usePos();
  const bridge = typeof window !== "undefined"
    ? (window as unknown as { cashmeDesktop?: { replayTour?: (images: string[]) => Promise<boolean>; isDesktop?: boolean } }).cashmeDesktop
    : undefined;
  return <button className="footer-tour-button" title="مشاهدة الجولة التعريفية (صور البرنامج)" onClick={() => { if (bridge?.replayTour) { void bridge.replayTour(settings.appearance.tourImages); notify("جارٍ فتح الجولة التعريفية…", "info"); } else notify("الجولة التعريفية متاحة داخل نسخة الويندوز", "info"); }}><AppIcon name="presentation" size={13} />الجولة</button>;
}

export function Footer() {
  const { currentUser, settings, online, openModal } = usePos();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const timer = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(timer); }, []);
  return <footer className="status-footer">
    <div className="footer-user"><span>المستخدم:</span><strong>{currentUser.name}</strong></div>
    <div className="footer-center"><time dir="ltr">{now ? `${now.toLocaleDateString("ar-EG")}  ${now.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : "—"}</time><b>تصميم وتنفيذ م/وائل الجمال <i /> <bdi>01222355769</bdi></b></div>
    <div className="footer-status"><TourButton /><span className={online ? "connected" : "disconnected"}>● النظام {online ? "متصل" : "غير متصل"}</span><button type="button" className={`license-pill ${settings.license.status}`} title="عرض الباقات الثلاث وكود الجهاز والتفعيل" onClick={() => openModal("activation")}><BadgeCheck size={13} />{settings.license.status === "licensed" ? "تفعيل / نسخة مرخصة" : "نسخة تجريبية"}</button></div>
  </footer>;
}

const CARD_STYLES = {
  light: { background: "#ffffff", textColor: "#1e293b", iconBackground: "#fff3e8", accentColor: "#ea580c" },
  colored: { background: "", textColor: "#ffffff", iconBackground: "rgba(255,255,255,.18)", accentColor: "#ffffff" },
  glass: { background: "rgba(255,255,255,.08)", textColor: "#e8eefb", iconBackground: "rgba(255,255,255,.12)", accentColor: "#fdba74" },
} as const;

export function Dashboard() {
  const { settings, navigate, openModal, invoices, notify, updateSettings } = usePos();
  const [group, setGroup] = useState<string>("الكل");
  const [expanded, setExpanded] = useState(false);
  const dashboardRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollY, scrollYProgress } = useScroll({ container: dashboardRef });
  const bannerY = useTransform(scrollY, [0, 260], [0, 72]);
  const bannerScale = useTransform(scrollY, [0, 260], [1, 0.9]);
  const bannerRadius = useTransform(scrollY, [0, 260], [15, 32]);
  const filtered = useMemo(() => group === "الكل" ? modules : modules.filter((module) => module.group === group), [group]);
  const visible = expanded ? filtered : filtered.slice(0, 15);
  const cards = settings.cards ?? { style: "light" as const, background: "#ffffff", textColor: "#1e293b", accentColor: "#ea580c", iconBackground: "#fff3e8", radius: 12, gap: 10, width: 150, height: 96, titleSize: 11, iconSize: 24, shadow: true, border: true };
  const cardVars = {
    "--card-bg": cards.style === "colored" ? "transparent" : cards.background,
    "--card-text": cards.textColor,
    "--card-accent": cards.accentColor,
    "--card-icon-bg": cards.iconBackground,
    "--card-icon-border": cards.style === "light" ? "color-mix(in srgb, " + cards.accentColor + " 26%, transparent)" : "rgba(255,255,255,.22)",
    "--card-radius": cards.radius,
    "--card-gap": cards.gap,
    "--card-width": cards.width,
    "--card-height": cards.height,
    "--card-title-size": cards.titleSize,
    "--card-icon-size": cards.iconSize,
    "--card-shadow": cards.shadow ? "0 8px 18px rgba(15,23,42,.09)" : "none",
    "--card-border": cards.border ? "rgba(226,232,240,.95)" : "transparent",
  } as React.CSSProperties;
  const cycleCardStyle = () => {
    const order = ["light", "colored", "glass"] as const;
    const next = order[(order.indexOf(cards.style) + 1) % order.length];
    const preset = CARD_STYLES[next];
    updateSettings({ cards: { ...cards, style: next, background: preset.background || "#ffffff", textColor: preset.textColor, iconBackground: preset.iconBackground, accentColor: preset.accentColor } });
    notify(`شكل الكروت: ${next === "light" ? "فاتح" : next === "colored" ? "ملون" : "زجاجي"}`);
  };
  const uploadBanner = (file?: File) => {
    if (!file) return;
    if (file.size > 2_500_000) { notify("اختر صورة بانر أقل من 2.5 ميجابايت", "error"); return; }
    const reader = new FileReader(); reader.onload = () => { updateSettings({ store: { ...settings.store, banner: { ...settings.store.banner, image: String(reader.result) } } }); notify("تم تغيير صورة بانر الرئيسية"); }; reader.readAsDataURL(file);
  };
  const cardOrder = settings.cards.order ?? [];
  const orderedCards = cardOrder.length ? [...visible].sort((a, b) => cardOrder.indexOf(a.id) - cardOrder.indexOf(b.id)) : visible;
  const launch = (module: typeof modules[number]) => {
    if (module.target) navigate(module.target as Screen);
    else if (module.modal === "lastPrint") { if (invoices[0]) openModal("print", invoices[0]); else notify("لا توجد فاتورة محفوظة للطباعة", "info"); }
    else if (module.modal) openModal(module.modal);
  };
  const uploadHomeBackground = async (file?: File) => {
    if (!file) return;
    try {
      const source = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error("تعذرت قراءة الصورة")); reader.readAsDataURL(file); });
      const image = await new Promise<HTMLImageElement>((resolve, reject) => { const element = new Image(); element.onload = () => resolve(element); element.onerror = () => reject(new Error("صيغة الصورة غير مدعومة")); element.src = source; });
      const scale = Math.min(1, 1920 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("تعذرت معالجة الصورة على هذا الجهاز");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      updateSettings({ appearance: { ...settings.appearance, homeBackground: canvas.toDataURL("image/jpeg", 0.85) } });
      notify("تم تحديث خلفية الرئيسية", "success");
    } catch (error) { notify(error instanceof Error ? error.message : "تعذر رفع الخلفية", "error"); }
  };
  return <div className={`dashboard-screen${settings.appearance.homeBackground ? " has-home-bg" : ""}`} ref={dashboardRef} style={{ ...cardVars, ...(settings.appearance.homeBackground ? { backgroundImage: `linear-gradient(rgba(2,6,23,${(settings.appearance.homeBackgroundDim ?? 0) / 100}),rgba(2,6,23,${(settings.appearance.homeBackgroundDim ?? 0) / 100})),url("${settings.appearance.homeBackground}")`, backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "local" } : {}) }}>
    <motion.i className="dashboard-scroll-progress" style={{ scaleX: scrollYProgress }} />
    <AnimatePresence>{settings.store.banner.enabled && settings.visibility.banner && <motion.section className="dashboard-banner" style={{ height: settings.store.banner.height, width: `${settings.store.banner.width}%`, marginInline: "auto", background: settings.store.banner.background, backgroundImage: settings.store.banner.image ? `linear-gradient(90deg,rgba(3,32,74,.78),rgba(3,32,74,.3)),url(${settings.store.banner.image})` : undefined, backgroundSize: "cover", backgroundPosition: "center", y: reduceMotion ? 0 : bannerY, scale: reduceMotion ? 1 : bannerScale, borderRadius: settings.store.banner.radius ?? (reduceMotion ? 15 : bannerRadius) }} initial={{ opacity: 0, clipPath: "inset(0 50% 0 50%)" }} animate={{ opacity: 1, clipPath: "inset(0 0% 0 0%)" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: .65, ease: [0.22, 1, 0.36, 1] }}>
      <div className="banner-lines" /><div className="banner-quick-actions"><label title="رفع صورة للبانر"><ImagePlus size={15} /><input type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(event) => uploadBanner(event.target.files?.[0])} /></label><button title="تخصيص البانر" onClick={() => navigate("settings")}><Palette size={15} /></button>{settings.store.banner.image && <button title="حذف صورة البانر" onClick={() => updateSettings({ store: { ...settings.store, banner: { ...settings.store.banner, image: "" } } })}><Trash2 size={14} /></button>}</div><div className="banner-copy"><small>نظام نقاط البيع الأكثر سهولة</small><h1>{settings.store.banner.title}</h1><p>{settings.store.banner.subtitle}</p></div>
      {settings.store.banner.showLogo && <div className="banner-logo"><img src="/logo-glossy.png" alt="CASH ME" style={{ height: Math.max(46, Math.min(84, settings.store.banner.height - 20)), width: "auto", objectFit: "contain" }} /></div>}
      <div className="banner-store"><strong>{settings.store.name}</strong><span>{settings.store.address}</span></div>
      {settings.store.banner.offer && <div className="banner-offer"><Sparkles size={13} /><span>{settings.store.banner.offerText}</span></div>}
    </motion.section>}</AnimatePresence>
    <section className="dashboard-panel">
      <div className="dashboard-heading"><div><span className="eyebrow">مساحة العمل الرئيسية</span><h2>ماذا تريد أن تنجز الآن؟</h2></div><div className="dashboard-heading-actions"><label className="heading-icon-button" title="رفع خلفية للرئيسية"><ImagePlus size={15} /><input type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(event) => { void uploadHomeBackground(event.target.files?.[0]); event.target.value = ""; }} /></label>{settings.appearance.homeBackground && <button type="button" className="heading-icon-button" title="إزالة خلفية الرئيسية" onClick={() => { updateSettings({ appearance: { ...settings.appearance, homeBackground: "" } }); notify("تمت إزالة خلفية الرئيسية", "info"); }}><Trash2 size={14} /></button>}<span className="module-count">{visible.length} من {filtered.length} وحدة</span></div></div>
      <div className="dashboard-filters">{["الكل", ...groups].map((item) => <button key={item} className={group === item ? "active" : ""} onClick={() => { setGroup(item); setExpanded(false); }}>{item}<span>{item === "الكل" ? modules.length : modules.filter((module) => module.group === item).length}</span></button>)}</div>
      <motion.div className={`dashboard-grid cards-style-${cards.style}`} layout>{orderedCards.map((module, index) => <motion.button
        key={module.id} className="dashboard-card" data-motion={settings.animations.buttons} onClick={() => launch(module)}
        style={{ ...(cards.style === "colored" ? { ["--card-bg" as string]: `linear-gradient(145deg,${module.color},color-mix(in srgb,${module.color} 72%,#000))` } : {}) } as React.CSSProperties}
        initial={{ opacity: 0, y: 24, scale: .92 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: Math.min(index * .025, .45), duration: .35 }} layout
      ><span className="dashboard-card-shine" /><span className="dashboard-card-icon"><AppIcon name={module.icon} size={cards.iconSize} /></span><strong>{module.title}</strong><i><AppIcon name="next" size={13} /></i></motion.button>)}</motion.div>
      {!expanded && filtered.length > 15 && <div className="cards-centered"><button className="cards-show-all" onClick={() => setExpanded(true)}>عرض كل الوحدات ({filtered.length})<ChevronLeft size={14} /></button></div>}
      {expanded && filtered.length > 15 && <div className="cards-centered"><button className="cards-show-all" onClick={() => setExpanded(false)}>عرض أقل</button></div>}
    </section>
    <button className="magic-style-button" title="تغيير شكل الكروت فوراً" onClick={cycleCardStyle}><Sparkles size={15} /></button>
  </div>;
}

export function MinimizedWindow({ onRestore }: { onRestore: () => void }) {
  const { settings, updateSettings, notify } = usePos();
  const image = settings.appearance.minimizeImage ?? "";
  const style = { "--min-from": settings.appearance.minimizeFrom, "--min-to": settings.appearance.minimizeTo, ...(image ? { backgroundImage: `linear-gradient(rgba(248,251,255,.78),rgba(219,230,240,.78)),url("${image}")`, backgroundSize: "cover", backgroundPosition: "center" } : {}) } as React.CSSProperties;
  const uploadImage = async (file?: File) => {
    if (!file) return;
    try {
      const source = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error("تعذرت قراءة الصورة")); reader.readAsDataURL(file); });
      const element = await new Promise<HTMLImageElement>((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = () => reject(new Error("صيغة الصورة غير مدعومة")); img.src = source; });
      const scale = Math.min(1, 1600 / Math.max(element.width, element.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(element.width * scale));
      canvas.height = Math.max(1, Math.round(element.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("تعذرت معالجة الصورة على هذا الجهاز");
      context.drawImage(element, 0, 0, canvas.width, canvas.height);
      updateSettings({ appearance: { ...settings.appearance, minimizeImage: canvas.toDataURL("image/jpeg", 0.8) } });
      notify("تم تحديث خلفية شاشة التصغير", "success");
    } catch (error) { notify(error instanceof Error ? error.message : "تعذر رفع الخلفية", "error"); }
  };
  return <main className="minimized-window" style={style}>
    <div className="minimized-tools">
      <label title="رفع خلفية لشاشة التصغير"><ImagePlus size={14} /><input type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(event) => { void uploadImage(event.target.files?.[0]); event.target.value = ""; }} /></label>
      {image && <button type="button" title="إزالة خلفية التصغير" onClick={() => { updateSettings({ appearance: { ...settings.appearance, minimizeImage: "" } }); notify("تمت إزالة خلفية شاشة التصغير", "info"); }}><Trash2 size={13} /></button>}
    </div>
    <motion.button onClick={onRestore} initial={{ scale: .8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}><BrandMark /><span>تم تصغير مساحة العمل</span><b>استعادة CASH ME</b></motion.button>
  </main>;
}

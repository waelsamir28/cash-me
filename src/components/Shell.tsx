"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform, type Variants } from "framer-motion";
import { Maximize2, Minimize2, Minus, Square, X, Volume2, VolumeX, Search, Settings2, Wifi, BadgeCheck, LogIn, LockKeyhole, UserRound, ImagePlus, Palette, Trash2, ArrowLeft, ArrowRight, BarChart3, Boxes, ReceiptText, Sparkles, UserPlus, Check, ShieldCheck } from "lucide-react";
import { usePos } from "./store";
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

export function SplashScreen({ finalLaunch = false }: { finalLaunch?: boolean }) {
  const { settings } = usePos();
  return (
    <motion.main className="splash-screen" exit={{ opacity: 0, scale: 1.02 }} transition={{ duration: .35 }}>
      <div className="splash-grid" /><div className="splash-orb one" /><div className="splash-orb two" />
      <section className="splash-content">
        <motion.div className="splash-logo-wrap" animate={{ y: [-9, 9, -9] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}>
          <div className="splash-logo-ring"><StoreLogo src={settings.store.logo} size={94} light /></div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .15 }} className="splash-title">
          <span>CASH YOU</span><h1>كاش يو</h1><p>نظام إدارة المبيعات ونقاط البيع</p>
        </motion.div>
        <div className="splash-progress"><motion.i initial={{ width: "3%" }} animate={{ width: "100%" }} transition={{ duration: finalLaunch ? 1.35 : 1.8, ease: "easeInOut" }} /></div>
        <small>{finalLaunch ? "لحظات ونبدأ... يتم تجهيز مساحة العمل بأمان" : "جاري تجهيز مساحة العمل..."}</small>
      </section>
      <footer className="splash-footer"><span>CASH YOU · v1.9.1</span><i /><span>تصميم وتنفيذ م/ وائل الجمال</span><i /> <bdi>01222355769</bdi></footer>
    </motion.main>
  );
}

const tourSlides = [
  { icon: Sparkles, eyebrow: "أهلاً بك", title: "كل شغلك في مكان واحد", text: "CASH YOU يجمع المبيعات والمشتريات والمخزون والحسابات في مساحة عمل عربية سهلة الاستخدام.", bullets: ["واجهة عربية واضحة وسريعة", "بيانات تجريبية جاهزة لتتعرف على النظام", "إعدادات تناسب طبيعة نشاطك"] },
  { icon: ReceiptText, eyebrow: "بيع أسرع", title: "الفواتير ونقطة البيع", text: "أنشئ فواتير البيع والشراء والمرتجعات، وتابع حسابات العملاء والموردين من شاشة واحدة.", bullets: ["بحث سريع عن الأصناف والباركود", "طرق دفع متعددة وحساب تلقائي", "طباعة ومراجعة سجل الفواتير"] },
  { icon: BarChart3, eyebrow: "صورة أوضح", title: "مخزون وتقارير تساعدك", text: "تابع حركة الأصناف والأرصدة والمؤشرات الرئيسية، وابدأ يومك من لوحة تحكم واحدة.", bullets: ["إدارة الأصناف والكميات", "تقارير للمبيعات والأرصدة", "إدارة مستخدمين وصلاحياتهم"] },
];

export function WelcomeTour() {
  const { settings, finishOnboarding } = usePos();
  const [step, setStep] = useState(0);
  const slide = tourSlides[step];
  const SlideIcon = slide.icon;
  return (
    <motion.main className="welcome-tour" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="tour-glow tour-glow-one" /><div className="tour-glow tour-glow-two" />
      <header className="tour-topbar"><div className="tour-brand"><StoreLogo src={settings.store.logo} size={42} light /><span><b>CASH YOU</b><small>كاش يو · دليل البداية</small></span></div><button type="button" className="tour-skip-top" onClick={finishOnboarding}>تخطي الكل <ArrowLeft size={16} /></button></header>
      <section className="tour-content" key={step}>
        <motion.div className="tour-art" initial={{ opacity: 0, scale: .88, y: 15 }} animate={{ opacity: 1, scale: 1, y: 0 }}>
          <div className="tour-art-orbit orbit-a" /><div className="tour-art-orbit orbit-b" />
          <div className="tour-art-card"><div className="tour-art-title"><span className="tour-art-mark"><SlideIcon size={24} /></span><span><b>{step === 0 ? "مساحة عملك" : step === 1 ? "نقطة البيع" : "لوحة المتابعة"}</b><small>جاهز لتنظيم شغلك</small></span><span className="tour-art-status"><i /> نشط</span></div>
            <div className="tour-art-stats"><div><small>مبيعات اليوم</small><b>١٢٬٤٥٠ <i>ج.م</i></b><em>+١٢٪</em></div><div><small>الأصناف</small><b>١٢٨</b><em>متاح</em></div></div>
            <div className="tour-art-bars"><span style={{ height: "34%" }} /><span style={{ height: "58%" }} /><span style={{ height: "43%" }} /><span style={{ height: "76%" }} /><span style={{ height: "55%" }} /><span style={{ height: "93%" }} /><span style={{ height: "68%" }} /></div>
          </div>
          <div className="tour-float-icon"><Boxes size={19} /></div><div className="tour-float-check"><Check size={17} /></div>
        </motion.div>
        <motion.div className="tour-copy" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .08 }}>
          <span className="tour-eyebrow"><span />{slide.eyebrow} <bdi>0{step + 1} / 03</bdi></span>
          <h1>{slide.title}</h1><p>{slide.text}</p>
          <ul>{slide.bullets.map((item) => <li key={item}><span><Check size={14} /></span>{item}</li>)}</ul>
          <div className="tour-dots">{tourSlides.map((item, index) => <button key={item.title} aria-label={`الشاشة ${index + 1}`} className={index === step ? "active" : ""} onClick={() => setStep(index)} />)}</div>
          <div className="tour-actions"><button className="tour-next" onClick={() => step < tourSlides.length - 1 ? setStep(step + 1) : finishOnboarding()}>{step === tourSlides.length - 1 ? <><Sparkles size={17} /> ابدأ الآن</> : <>التالي <ArrowLeft size={17} /></>}</button><button className="tour-skip" onClick={finishOnboarding}>تخطي الكل <ArrowRight size={15} /></button></div>
        </motion.div>
      </section>
      <footer className="tour-footer"><span><ShieldCheck size={15} /> بياناتك محفوظة على جهازك</span><span>CASH YOU · v1.9.1 <i /> تصميم وتنفيذ م/ وائل الجمال <i /> <bdi>01222355769</bdi></span></footer>
    </motion.main>
  );
}

export function LoginScreen() {
  const { settings, login, mutate } = usePos();
  const [username, setUsername] = useState(settings.login.username);
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [registerMode, setRegisterMode] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = (event: FormEvent) => {
    event.preventDefault(); setError("");
    if (!login(username, password)) setError("بيانات الدخول غير صحيحة أو المستخدم غير نشط");
  };
  const register = async (event: FormEvent) => {
    event.preventDefault(); setError("");
    if (password.length < 4) { setError("كلمة المرور يجب ألا تقل عن ٤ أحرف"); return; }
    if (password !== confirmPassword) { setError("كلمتا المرور غير متطابقتين"); return; }
    setBusy(true);
    try {
      await mutate("addUser", { name: name.trim(), username: username.trim(), password, role: "مدير النظام", active: true });
      setRegisterMode(false); setPassword(""); setConfirmPassword(""); setName("");
      setError("تم إنشاء المستخدم. سجّل الدخول ببياناتك الجديدة.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "تعذر إنشاء المستخدم"); }
    finally { setBusy(false); }
  };
  return (
    <motion.main className="login-screen" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="login-decoration" />
      <motion.form className={`login-card ${registerMode ? "register-card" : ""}`} onSubmit={registerMode ? register : submit} initial={{ opacity: 0, y: 25, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }}>
        <StoreLogo src={settings.store.logo} size={66} />
        <div className="login-brand">CASH YOU <span>كاش يو</span></div>
        <h1>{registerMode ? "إنشاء مستخدم جديد" : settings.login.welcome}</h1>
        <p>{registerMode ? "أدخل بيانات الحساب الأول للبدء" : "سجّل الدخول أو أنشئ حساباً للبدء"}</p>
        <div className="login-tabs"><button type="button" className={!registerMode ? "selected" : ""} onClick={() => { setRegisterMode(false); setError(""); }}>تسجيل الدخول</button><button type="button" className={registerMode ? "selected" : ""} onClick={() => { setRegisterMode(true); setError(""); }}>مستخدم جديد</button></div>
        {registerMode && <label className="login-field"><UserPlus size={18} /><input value={name} onChange={(e) => setName(e.target.value)} placeholder="الاسم بالكامل" required /></label>}
        <label className="login-field"><UserRound size={19} /><input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="اسم المستخدم" autoFocus required /></label>
        <label className="login-field"><LockKeyhole size={19} /><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="كلمة المرور" required /></label>
        {registerMode && <label className="login-field"><ShieldCheck size={18} /><input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="تأكيد كلمة المرور" required /></label>}
        {error && <div className={`form-error ${error.startsWith("تم إنشاء") ? "form-success" : ""}`}>{error}</div>}
        <button className="primary-button login-submit" type="submit" disabled={busy}>{registerMode ? <><UserPlus size={18} />{busy ? "جارٍ إنشاء الحساب..." : "إنشاء الحساب"}</> : <><LogIn size={19} />دخول إلى النظام</>}</button>
        {!registerMode && <div className="login-hint"><strong>بيانات الدخول التجريبية</strong><span>اسم المستخدم: <bdi>{settings.login.username}</bdi></span><span>كلمة المرور: <bdi>{settings.login.password}</bdi></span></div>}
      </motion.form>
      <footer className="splash-footer"><span>CASH YOU · v1.9.1</span><i /> تصميم وتنفيذ م/ وائل الجمال <i /> <bdi>01222355769</bdi></footer>
    </motion.main>
  );
}

export function Header({ onMinimize }: { onMinimize: () => void }) {
  const { settings, navigate, screen, openModal, sound, setSound, online, notify, logout } = usePos();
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
        <div className="menu-anchor" ref={menuRef}>
          <button type="button" className={`header-menu-button ${menuOpen ? "active" : ""}`} onClick={() => setMenuOpen((value) => !value)}><AppIcon name="menu" size={18} /><span>القائمة</span></button>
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
        <button className={`header-home-button ${screen === "home" ? "active" : ""}`} onClick={() => navigate("home")}><AppIcon name="home" size={17} /><span>الرئيسية</span></button>
        <button className="header-brand" onClick={() => navigate("home")}><BrandMark /></button>
        {settings.visibility.globalSearch && <button className="header-icon-button search-button" onClick={() => openModal("search")} title="البحث الشامل"><Search size={18} /><span>بحث</span></button>}
      </div>
      <div className="header-left">
        {settings.visibility.sound && <button className="window-icon" title={sound ? "كتم الصوت" : "تشغيل الصوت"} onClick={() => setSound(!sound)}>{sound ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>}
        {settings.visibility.fullscreen && <button className="fullscreen-button" onClick={toggleFullscreen}>{fullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}<span>{fullscreen ? "استعادة الشاشة" : "تكبير الشاشة"}</span></button>}
        {settings.visibility.windowControls && <div className="window-controls">
          <button onClick={onMinimize} title="تصغير"><Minus size={15} /></button>
          <button onClick={toggleFullscreen} title="تكبير">{fullscreen ? <Minimize2 size={13} /> : <Square size={12} />}</button>
          <button className="window-close" onClick={() => openModal("close", { logout })} title="إغلاق"><X size={15} /></button>
        </div>}
        {!online && <span className="offline-dot" title="غير متصل"><Wifi size={15} /></span>}
      </div>
    </header>
  );
}

export function Footer() {
  const { currentUser, settings, online } = usePos();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); const timer = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(timer); }, []);
  return <footer className="status-footer">
    <div className="footer-user"><span>المستخدم:</span><strong>{currentUser.name}</strong></div>
    <div className="footer-center"><time dir="ltr">{now ? `${now.toLocaleDateString("ar-EG")}  ${now.toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}` : "—"}</time><b><bdi>CASH YOU · v1.9.1</bdi><i />تصميم وتنفيذ م/ وائل الجمال <i /> <bdi>01222355769</bdi></b></div>
    <div className="footer-status"><span className={online ? "connected" : "disconnected"}>● النظام {online ? "متصل" : "غير متصل"}</span><span className={`license-pill ${settings.license.status}`}><BadgeCheck size={13} />{settings.license.status === "licensed" ? "تفعيل / نسخة مرخصة" : "نسخة تجريبية"}</span></div>
  </footer>;
}

export function Dashboard() {
  const { settings, navigate, openModal, invoices, notify, updateSettings } = usePos();
  const [group, setGroup] = useState<string>("الكل");
  const dashboardRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollY, scrollYProgress } = useScroll({ container: dashboardRef });
  const bannerY = useTransform(scrollY, [0, 260], [0, 72]);
  const bannerScale = useTransform(scrollY, [0, 260], [1, 0.9]);
  const bannerRadius = useTransform(scrollY, [0, 260], [15, 32]);
  const filtered = useMemo(() => group === "الكل" ? modules : modules.filter((module) => module.group === group), [group]);
  const uploadBanner = (file?: File) => {
    if (!file) return;
    if (file.size > 2_500_000) { notify("اختر صورة بانر أقل من 2.5 ميجابايت", "error"); return; }
    const reader = new FileReader(); reader.onload = () => { updateSettings({ store: { ...settings.store, banner: { ...settings.store.banner, image: String(reader.result) } } }); notify("تم تغيير صورة بانر الرئيسية"); }; reader.readAsDataURL(file);
  };
  const launch = (module: typeof modules[number]) => {
    if (module.target) navigate(module.target as Screen);
    else if (module.modal === "lastPrint") { if (invoices[0]) openModal("print", invoices[0]); else notify("لا توجد فاتورة محفوظة للطباعة", "info"); }
    else if (module.modal) openModal(module.modal);
  };
  return <div className="dashboard-screen" ref={dashboardRef}>
    <motion.i className="dashboard-scroll-progress" style={{ scaleX: scrollYProgress }} />
    <AnimatePresence>{settings.store.banner.enabled && settings.visibility.banner && <motion.section className="dashboard-banner" style={{ height: settings.store.banner.height, background: settings.store.banner.background, backgroundImage: settings.store.banner.image ? `linear-gradient(90deg,rgba(3,32,74,.78),rgba(3,32,74,.3)),url(${settings.store.banner.image})` : undefined, backgroundSize: "cover", backgroundPosition: "center", y: reduceMotion ? 0 : bannerY, scale: reduceMotion ? 1 : bannerScale, borderRadius: reduceMotion ? 15 : bannerRadius }} initial={{ opacity: 0, clipPath: "inset(0 50% 0 50%)" }} animate={{ opacity: 1, clipPath: "inset(0 0% 0 0%)" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: .65, ease: [0.22, 1, 0.36, 1] }}>
      <div className="banner-lines" /><div className="banner-quick-actions"><label title="رفع صورة للبانر"><ImagePlus size={15} /><input type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(event) => uploadBanner(event.target.files?.[0])} /></label><button title="تخصيص البانر" onClick={() => navigate("settings")}><Palette size={15} /></button>{settings.store.banner.image && <button title="حذف صورة البانر" onClick={() => updateSettings({ store: { ...settings.store, banner: { ...settings.store.banner, image: "" } } })}><Trash2 size={14} /></button>}</div><div className="banner-copy"><small>نظام نقاط البيع الأكثر سهولة</small><h1>{settings.store.banner.title}</h1><p>{settings.store.banner.subtitle}</p></div>
      {settings.store.banner.showLogo && <div className="banner-logo"><StoreLogo src={settings.store.logo} size={Math.min(84, settings.store.banner.height - 20)} light /></div>}
      <div className="banner-store"><strong>{settings.store.name}</strong><span>{settings.store.address}</span></div>
    </motion.section>}</AnimatePresence>
    <section className="dashboard-panel">
      <div className="dashboard-heading"><div><span className="eyebrow">مساحة العمل الرئيسية</span><h2>ماذا تريد أن تنجز الآن؟</h2></div><span className="module-count">{filtered.length} وحدة متاحة</span></div>
      <div className="dashboard-filters">{["الكل", ...groups].map((item) => <button key={item} className={group === item ? "active" : ""} onClick={() => setGroup(item)}>{item}<span>{item === "الكل" ? modules.length : modules.filter((module) => module.group === item).length}</span></button>)}</div>
      <motion.div className="dashboard-grid" layout>{filtered.map((module, index) => <motion.button
        key={module.id} className="dashboard-card" data-motion={settings.animations.buttons} onClick={() => launch(module)} style={{ "--card-color": module.color } as React.CSSProperties}
        initial={{ opacity: 0, y: 24, scale: .92 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: Math.min(index * .025, .45), duration: .35 }} layout
      ><span className="dashboard-card-shine" /><span className="dashboard-card-icon"><AppIcon name={module.icon} size={25} /></span><strong>{module.title}</strong><i><AppIcon name="next" size={13} /></i></motion.button>)}</motion.div>
    </section>
  </div>;
}

export function MinimizedWindow({ onRestore }: { onRestore: () => void }) {
  return <main className="minimized-window"><motion.button onClick={onRestore} initial={{ scale: .8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}><BrandMark /><span>تم تصغير مساحة العمل</span><b>استعادة CASH YOU</b></motion.button></main>;
}

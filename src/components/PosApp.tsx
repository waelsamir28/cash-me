"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { PosProvider, usePos } from "./store";
import { Dashboard, NavRail, Footer, Header, LoginScreen, MinimizedWindow, ScreenMotion, SplashScreen } from "./Shell";
import { UpdateNotice } from "./UpdateNotice";
import { InvoiceWorkspace } from "./InvoiceWorkspace";
import { SettingsPage } from "./SettingsPage";
import { GlobalModals } from "./GlobalModals";
import { HoldsPage, InvoicesPage, ModuleScreen, PartiesPage, ProductsPage, ReportsPage, UsersPage } from "./ManagementPages";
import { Toasts } from "./ui";
import { LockScreen } from "./LockScreen";

function ActiveScreen() {
  const { screen, settings } = usePos();
  if (screen === "home") {
    const rail = settings.appearance.railEnabled !== false;
    return (
      <div className={`dash-shell ${rail ? "" : "no-rail"}`}>
        {rail && <NavRail />}
        <Dashboard />
      </div>
    );
  }
  if (["sale", "purchase", "saleReturn", "purchaseReturn", "quote"].includes(screen)) return <InvoiceWorkspace key={screen} type={screen as "sale" | "purchase" | "saleReturn" | "purchaseReturn" | "quote"} />;
  if (screen === "holds") return <HoldsPage />;
  if (screen === "products") return <ProductsPage />;
  if (screen === "parties") return <PartiesPage />;
  if (screen === "invoices") return <InvoicesPage />;
  if (screen === "reports") return <ReportsPage />;
  if (screen === "users") return <UsersPage />;
  if (screen === "settings") return <SettingsPage />;
  if (screen.startsWith("module:")) return <ModuleScreen id={screen.slice(7)} />;
  return <Dashboard />;
}

function Desktop() {
  const { phase, settings, screen, openModal, closeModal, toasts, locked } = usePos();
  const [minimized, setMinimized] = useState(false);
  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (locked) return;
      const parts = (settings.keys?.search ?? "Ctrl+K").split("+").map((part) => part.trim().toLowerCase());
      const targetKey = parts[parts.length - 1] ?? "k";
      const needCtrl = parts.includes("ctrl");
      const needAlt = parts.includes("alt");
      const needShift = parts.includes("shift");
      const ctrlPressed = event.ctrlKey || event.metaKey;
      if (event.key.toLowerCase() === targetKey && needCtrl === ctrlPressed && needAlt === event.altKey && needShift === event.shiftKey) { event.preventDefault(); if (settings.visibility.globalSearch) openModal("search"); }
      if (event.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", keys); return () => window.removeEventListener("keydown", keys);
  }, [openModal, closeModal, settings.visibility.globalSearch, settings.keys?.search, locked]);
  if (phase === "splash") return <SplashScreen />;
  if (phase === "login") return <><LoginScreen /><Toasts items={toasts} /></>;
  if (minimized) return <MinimizedWindow onRestore={() => setMinimized(false)} />;
  const style = {
    "--primary": settings.appearance.primaryColor,
    "--primary-hover": settings.appearance.hoverColor,
    "--primary-pressed": settings.appearance.pressedColor,
    "--button-text": settings.appearance.textColor,
    "--font-scale": settings.appearance.fontScale / 100,
    "--font-weight": settings.appearance.fontWeight ?? 600,
    "--font-tracking": settings.appearance.letterSpacing ?? 0,
    "--bar-from": settings.appearance.barFrom ?? "#0a1b34",
    "--bar-to": settings.appearance.barGradient === false
      ? (settings.appearance.barFrom ?? "#0a1b34")
      : (settings.appearance.barTo ?? "#123a6b"),
    "--bar-text": settings.appearance.barTextColor,
    "--bar-button": settings.appearance.barButtonColor,
    "--bar-button-text": settings.appearance.barButtonTextColor,
    "--rail-text": settings.appearance.railTextColor,
    "--footer-from": settings.appearance.footerFrom,
    "--footer-to": settings.appearance.footerTo,
    "--footer-text": settings.appearance.footerTextColor,
    "--rail-from": settings.appearance.railFrom ?? "#050e1c",
    "--rail-to": settings.appearance.railTo ?? "#0a1b34",
    "--rail-w": `${settings.appearance.railWidth ?? 96}px`,
    "--min-from": settings.appearance.minimizeFrom ?? "#eef3f9",
    "--min-to": settings.appearance.minimizeTo ?? "#cfe0f2",
    "--panel-bg": settings.appearance.panelColor ?? "#ffffff",
    "--panel-title": settings.appearance.panelTitleColor ?? "#0a1b34",
  } as CSSProperties;
  return <main className="app-shell" dir="rtl" data-theme={settings.appearance.theme} data-font={settings.appearance.fontFamily} data-button-style={settings.appearance.buttonStyle} data-button-motion={settings.animations.buttons} style={style}>
    <Header onMinimize={() => setMinimized(true)} />
    <div className="workspace"><AnimatePresence mode="wait" initial={false}><ScreenMotion screen={screen}><ActiveScreen /></ScreenMotion></AnimatePresence></div>
    <Footer />
    <UpdateNotice />
    <GlobalModals />
    <Toasts items={toasts} />
    {locked && <LockScreen />}
  </main>;
}

export default function PosApp() {
  return <MotionConfig reducedMotion="user"><PosProvider><Desktop /></PosProvider></MotionConfig>;
}

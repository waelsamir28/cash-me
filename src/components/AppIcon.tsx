"use client";

import {
  Activity, PanelRightClose, PanelRightOpen, AlertTriangle, ArrowLeftRight, BadgeCheck, Banknote, Barcode, Boxes, CalendarDays,
  ChartNoAxesCombined, Check, ChevronLeft, ChevronRight, CircleDollarSign, ClipboardCheck,
  Contact, Database, DatabaseBackup, Files, Home, Maximize2, Menu, Minimize2, Minus, Monitor,
  PackagePlus, Palette, Plus, Presentation, Printer, ReceiptText, RotateCcw, ScanBarcode,
  Search, Settings2, ShieldCheck, ShoppingCart, Square, StickyNote, Store, TrendingUp, Truck,
  Undo2, Users, Volume2, VolumeX, WalletCards, X, type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  activity: Activity, alert: AlertTriangle, moves: ArrowLeftRight, badge: BadgeCheck,
  cash: Banknote, barcode: Barcode, boxes: Boxes, calendar: CalendarDays, chart: ChartNoAxesCombined,
  check: Check, previous: ChevronRight, next: ChevronLeft, expense: CircleDollarSign,
  clipboard: ClipboardCheck, card: Contact, database: Database, backup: DatabaseBackup,
  files: Files, home: Home, maximize: Maximize2, menu: Menu, minimize: Minimize2,
  minus: Minus, monitor: Monitor, packagePlus: PackagePlus, palette: Palette, plus: Plus,
  presentation: Presentation, printer: Printer, receipt: ReceiptText, reset: RotateCcw,
  scan: ScanBarcode, search: Search, settings: Settings2, shield: ShieldCheck,
  shopping: ShoppingCart, square: Square, note: StickyNote, store: Store, trending: TrendingUp,
  truck: Truck, return: Undo2, users: Users, volume: Volume2, mute: VolumeX,
  wallet: WalletCards, close: X, railHide: PanelRightClose, railShow: PanelRightOpen,
};

export function AppIcon({ name, size = 20, strokeWidth = 1.9 }: { name: string; size?: number; strokeWidth?: number }) {
  const Icon = icons[name] ?? Store;
  return <Icon size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
}

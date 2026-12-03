import { doublePrecision, integer, jsonb, pgTable, serial, text, timestamp, boolean } from "drizzle-orm/pg-core";
import type { AppSettings, InvoiceLine } from "@/lib/types";

export const settings = pgTable("pos_settings", {
  id: text("id").primaryKey(),
  data: jsonb("data").$type<AppSettings>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const categories = pgTable("pos_categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  color: text("color").notNull().default("#2563eb"),
});

export const products = pgTable("pos_products", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  barcode: text("barcode").notNull(),
  name: text("name").notNull(),
  categoryId: text("category_id").notNull(),
  unit: text("unit").notNull().default("قطعة"),
  price: doublePrecision("price").notNull().default(0),
  cost: doublePrecision("cost").notNull().default(0),
  stock: doublePrecision("stock").notNull().default(0),
  minStock: doublePrecision("min_stock").notNull().default(0),
  unitsPerBox: integer("units_per_box").notNull().default(12),
  boxPrice: doublePrecision("box_price").notNull().default(0),
});

export const parties = pgTable("pos_parties", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  name: text("name").notNull(),
  phone: text("phone").notNull().default(""),
  address: text("address").notNull().default(""),
  balance: doublePrecision("balance").notNull().default(0),
});

export const users = pgTable("pos_users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull(),
  active: boolean("active").notNull().default(true),
});

export const invoices = pgTable("pos_invoices", {
  id: serial("id").primaryKey(),
  number: integer("number").notNull().unique(),
  type: text("type").notNull(),
  partyId: text("party_id").notNull(),
  partyName: text("party_name").notNull(),
  paymentMethod: text("payment_method").notNull(),
  paymentType: text("payment_type").notNull(),
  items: jsonb("items").$type<InvoiceLine[]>().notNull(),
  net: doublePrecision("net").notNull(),
  paid: doublePrecision("paid").notNull(),
  previousBalance: doublePrecision("previous_balance").notNull(),
  balanceAfter: doublePrecision("balance_after").notNull(),
  overpaymentMode: text("overpayment_mode"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  userName: text("user_name").notNull(),
  sourceInvoiceId: integer("source_invoice_id"),
});

export const holds = pgTable("pos_holds", {
  id: text("id").primaryKey(),
  partyId: text("party_id").notNull().default(""),
  partyName: text("party_name").notNull().default(""),
  docType: text("doc_type").notNull().default("sale"),
  paymentMethod: text("payment_method").notNull().default(""),
  paymentType: text("payment_type").notNull().default("نقدي"),
  items: jsonb("items").$type<import("@/lib/types").InvoiceLine[]>().notNull(),
  net: doublePrecision("net").notNull().default(0),
  userName: text("user_name").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const records = pgTable("pos_records", {
  id: serial("id").primaryKey(),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  amount: doublePrecision("amount").notNull().default(0),
  details: text("details").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

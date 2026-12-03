/**
 * Table definitions for the embedded (desktop) PostgreSQL instance.
 * Mirrors `src/db/schema.ts` — keep both in sync when the schema changes.
 */
export const SETUP_SQL = `
create table if not exists pos_settings (
  id text primary key,
  data jsonb not null,
  updated_at timestamp with time zone not null default now()
);

create table if not exists pos_categories (
  id text primary key,
  name text not null,
  color text not null default '#2563eb'
);

create table if not exists pos_products (
  id text primary key,
  code text not null unique,
  barcode text not null,
  name text not null,
  category_id text not null,
  unit text not null default 'قطعة',
  price double precision not null default 0,
  cost double precision not null default 0,
  stock double precision not null default 0,
  min_stock double precision not null default 0,
  units_per_box integer not null default 12,
  box_price double precision not null default 0
);

create table if not exists pos_parties (
  id text primary key,
  type text not null,
  name text not null,
  phone text not null default '',
  address text not null default '',
  balance double precision not null default 0
);

create table if not exists pos_users (
  id text primary key,
  name text not null,
  username text not null unique,
  password text not null,
  role text not null,
  active boolean not null default true
);

create table if not exists pos_invoices (
  id serial primary key,
  number integer not null unique,
  type text not null,
  party_id text not null,
  party_name text not null,
  payment_method text not null,
  payment_type text not null,
  items jsonb not null,
  net double precision not null,
  paid double precision not null,
  previous_balance double precision not null,
  balance_after double precision not null,
  overpayment_mode text,
  created_at timestamp with time zone not null default now(),
  user_name text not null,
  source_invoice_id integer
);

create table if not exists pos_holds (
  id text primary key,
  party_id text not null default '',
  party_name text not null default '',
  doc_type text not null default 'sale',
  payment_method text not null default '',
  payment_type text not null default 'نقدي',
  items jsonb not null,
  net double precision not null default 0,
  user_name text not null default '',
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

create table if not exists pos_records (
  id serial primary key,
  kind text not null,
  title text not null,
  amount double precision not null default 0,
  details text not null default '',
  created_at timestamp with time zone not null default now()
);
`;

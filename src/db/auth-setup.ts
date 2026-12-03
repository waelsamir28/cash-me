// Applied only by the future coordinated auth migration, not by app startup.
export const AUTH_SETUP_SQL = `
create table if not exists auth_user (
  id text primary key, name text not null, email text not null unique,
  email_verified boolean not null default false, image text,
  username text unique, display_username text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists auth_session (
  id text primary key, expires_at timestamptz not null, token text not null unique,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  ip_address text, user_agent text, user_id text not null references auth_user(id) on delete cascade
);
create index if not exists auth_session_user_id_idx on auth_session(user_id);
create table if not exists auth_account (
  id text primary key, account_id text not null, provider_id text not null,
  user_id text not null references auth_user(id) on delete cascade,
  access_token text, refresh_token text, id_token text,
  access_token_expires_at timestamptz, refresh_token_expires_at timestamptz,
  scope text, password text, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists auth_account_user_id_idx on auth_account(user_id);
create unique index if not exists auth_account_provider_identity_idx on auth_account(provider_id, account_id);
create table if not exists auth_verification (
  id text primary key, identifier text not null, value text not null, expires_at timestamptz not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists auth_verification_identifier_idx on auth_verification(identifier);
create table if not exists auth_migration_state (
  id text primary key, completed boolean not null default false
);
`;

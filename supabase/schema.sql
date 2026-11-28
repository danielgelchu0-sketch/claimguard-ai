-- ClaimGuard AI — Supabase Schema
-- Paste this into your Supabase Project -> SQL Editor and click "Run".

create table if not exists public.bounties (
  id uuid primary key default gen_random_uuid(),
  bounty_pda text unique not null,
  vault_pda text not null,
  bounty_id text not null,
  creator text not null,
  recipient text,
  verifier text not null,
  title text not null,
  target_url text not null,
  target_url_hash text not null,
  condition text not null,
  reward_sol numeric not null,
  reward_lamports bigint not null,
  expires_at bigint not null,
  status text not null default 'Open' check (status in ('Open', 'Claimed', 'Refunded')),
  claimant text,
  proof_hash text,
  proof_snippet text,
  proof_source text,
  create_tx_sig text,
  claim_tx_sig text,
  refund_tx_sig text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security with permissive public read/write for hackathon demo
-- (Production deployments should restrict writes to authenticated/service roles.)
alter table public.bounties enable row level security;

drop policy if exists "Allow public read on bounties" on public.bounties;
create policy "Allow public read on bounties"
  on public.bounties for select
  using (true);

drop policy if exists "Allow public insert on bounties" on public.bounties;
create policy "Allow public insert on bounties"
  on public.bounties for insert
  with check (true);

drop policy if exists "Allow public update on bounties" on public.bounties;
create policy "Allow public update on bounties"
  on public.bounties for update
  using (true);

-- Enable Supabase Realtime on the bounties table
alter publication supabase_realtime add table public.bounties;

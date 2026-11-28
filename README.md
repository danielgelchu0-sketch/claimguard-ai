# ClaimGuard AI — Verifiable Web-to-Onchain Bounty Escrow

> **Dev3Pack Global Hackathon (Nov 27–29, 2026)** • Built on **Solana Devnet** with **Anchor 1.2.2**, **Firecrawl**, **ElevenLabs**, and **Supabase**.

ClaimGuard AI eliminates manual bounty triage and blind payout risk. Creators lock SOL into deterministic Anchor PDA escrow vaults tied to a **target URL SHA-256 hash**, a **verification condition**, and an **expiration timestamp**. When a bounty hunter submits a claim, ClaimGuard scrapes the live URL with **Firecrawl**, evaluates the condition, hashes the canonical Markdown snapshot on-chain, atomically releases the escrowed SOL via `verify_and_claim`, and plays an instant **ElevenLabs** spoken verification briefing.

---

## Live Solana Devnet Deployment

| Artifact | Value |
|---|---|
| **Cluster** | Solana Devnet (`https://api.devnet.solana.com`) |
| **Program ID** | `FoMoZrV1KYRMWth1XzVrktD6m8Y4ToujeMNj9qS7MB2o` |
| **ProgramData Account** | `6zkx2WEq3jPNFSGhfyAAfttUU6Rvg7WNY5fHm1Uy8tF6` |
| **Upgrade Authority** | `GYigcTw5Ytt97SHXhLBvb1LKiwuFsXd12yY9LCPquxAM` |
| **Devnet Verifier Pubkey** | `487EpTqtnVY2xSwiLtwbDovyXXNmdnfeCU7SEojmvS7g` |
| **Explorer** | https://explorer.solana.com/address/FoMoZrV1KYRMWth1XzVrktD6m8Y4ToujeMNj9qS7MB2o?cluster=devnet |

---

## Architecture

```mermaid
flowchart LR
    Creator["Creator Wallet (Phantom/Solflare)"] -->|"1. create_bounty (SOL + URL SHA-256 + condition + expiry)"| Anchor["ClaimGuard Anchor Program (Devnet)"]
    Anchor -->|"Locks SOL"| Vault["EscrowVault PDA (seeds: vault, bounty)"]
    Anchor -->|"Stores state"| Bounty["BountyEscrow PDA (seeds: bounty, creator, bounty_id)"]

    Hunter["Claimant Clicks Verify & Claim"] -->|"2. POST /api/verify"| Firecrawl["Firecrawl /v1/scrape (Markdown + SHA-256 proof)"]
    Firecrawl -->|"3. Condition Passed + proof_hash"| Verifier["Authorized Verifier Keypair Signs Tx"]
    Verifier -->|"4. verify_and_claim(proof_hash, verified_url_hash)"| Anchor
    Vault -->|"5. Atomic SOL Transfer"| Hunter

    Verifier -->|"6. Spoken Briefing"| ElevenLabs["ElevenLabs /api/voice-brief"]
    Anchor -->|"7. Live Proof Feed"| Supabase["Supabase Realtime (with Local JSON Fallback)"]
```

---

## Smart Contract (`programs/claimguard/src/`)

Built with **Anchor 1.2.2** using modular instructions, PDA validation, `checked_add`/`checked_sub` arithmetic, and custom `ClaimGuardError` variants:

- **`create_bounty`**: Initializes a `BountyEscrow` PDA (`["bounty", creator, bounty_id_le]`) and transfers `reward_lamports` (>= `0.001 SOL`) into the deterministic `EscrowVault` PDA (`["vault", bounty]`). Supports both targeted recipients (`Some(Pubkey)`) and open bounties (`None`).
- **`verify_and_claim`**: Enforces `status == Open`, `Clock::unix_timestamp <= expires_at`, authorized `verifier` signature, recipient check (if targeted), non-zero `proof_hash`, and `verified_url_hash == bounty.target_url_hash` before atomically transferring SOL from `EscrowVault` to `claimant`.
- **`refund_expired`**: Allows `creator` to reclaim locked SOL from `EscrowVault` once `Clock::unix_timestamp > expires_at` without a valid claim.

---

## Sponsor Integrations

1. **Solana & Anchor 1.2.2**: On-chain custody, deterministic PDA vaults, on-chain URL hash commitment, and atomic payouts/refunds verified via Rust LiteSVM (`cargo test`) and TypeScript integration tests (`tests/claimguard.ts`).
2. **Firecrawl (`app/src/lib/verifier.ts`, `/api/verify`)**: Scrapes target URLs via `POST https://api.firecrawl.dev/v1/scrape` into clean Markdown, hashes the canonical snapshot (`SHA-256`), and evaluates proof conditions before signing `verify_and_claim`. Includes an automatic live-fetch fallback when `FIRECRAWL_API_KEY` is unset.
3. **ElevenLabs (`app/src/app/api/voice-brief/route.ts`)**: Generates spoken neural audio verification briefings (`eleven_flash_v2_5`) whenever a claim succeeds or fails, with an automatic browser Web Speech API fallback when `ELEVENLABS_API_KEY` is unset.
4. **Supabase (`supabase/schema.sql`, `app/src/lib/bounty-store.ts`)**: Stores bounty metadata, proof hashes, Markdown excerpts, and transaction signatures with live Realtime feed updates, plus an automatic local JSON fallback (`.claimguard-store.json`) before keys are added.

---

## Setup & Local Run

### 1. Paste Sponsor API Keys
Edit `app/.env.local` (pre-populated with your Devnet Program ID and funded Verifier keypair):

```env
FIRECRAWL_API_KEY=fc-...
ELEVENLABS_API_KEY=sk_...
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

### 2. Initialize Supabase Table (Optional if using local JSON fallback)
Open your Supabase project's **SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql).

### 3. Run the Web App
```bash
cd app
npm run dev
```
Open **http://localhost:3000**, switch Phantom/Solflare to **Solana Devnet**, and connect your wallet.

### 4. Run Smart Contract Tests
```bash
# Fast Rust LiteSVM unit/integration tests
cargo test

# Full Anchor TypeScript integration tests against local validator
anchor test --validator legacy
```

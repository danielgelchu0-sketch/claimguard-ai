# Dev3Pack Global Hackathon 2026 — Research & Project Ideas

**Prepared:** November 27, 2026  
**Target Event:** Dev3Pack Global Hackathon (November 27–29, 2026)  
**Target Toolchain (per [`AGENTS.md`](./AGENTS.md)):**
- **OS:** Fedora Linux 44
- **Rust:** `1.100.0`
- **Solana CLI:** `4.4.1` (Agave), configured for `devnet`
- **Anchor CLI:** `1.2.2` (`declare_id!`, `#[program]`, `#[derive(Accounts)]`, PDA seeds/bumps, `checked_add`/`checked_sub`, TypeScript/Rust integration tests via `anchor test`)
- **Frontend Stack:** `@solana/web3.js` + `@coral-xyz/anchor` targeting Solana Devnet (plus React Native / Expo + Mobile Wallet Adapter for Solana Mobile tracks)

---

## 1. Live Hackathon Intelligence (`hack.dev3pack.xyz` & `dapp.ing`)

### Event Format & Timeline
- **Dates:** November 27–29, 2026 (following the Nov 2–27 Solana Rust Bootcamp).
- **Format:** Hybrid global student hackathon — online submissions plus 30+ IRL build stations across Africa, Latin America, Europe, and Asia.
- **Follow-on Pipeline:** Top-performing teams and standout underrepresented builders earn direct invitations to **The Bridge Accelerator** (8-week startup accelerator starting December 7, 2026).

### Live Tracks & Prizes
| Track / Award | Prize / Reward | Notes |
|---|---|---|
| **Best App Overall on Solana** | **$10,000+** top prize pool | Main track for high-impact Solana dApps built by student/solo/team builders. |
| **Best Mobile App (Solana Mobile)** | **Solana Seeker phones** (+ track recognition) | Requires genuine mobile-first UX and Solana Mobile Stack / Mobile Wallet Adapter (MWA) compatibility. |
| **Local Country Tracks** | **$500** local awards | Awarded across selected regional hubs / build stations. |
| **The Bridge Accelerator** | Direct cohort entry (Dec 7, 2026) | Dedicated spots for top teams and underrepresented talent. |

### Judging Criteria & Submission Rules
Based on the live hackathon listing on `dapp.ing/hackathons/dev3pack-global-hackathon-2026`:
- **Two-Stage Evaluation Process** scored on **Product** and **Technical** rubrics:
  - **Stage 1:** Initial scoring of every submitted project.
  - **Stage 2 (Top 100):** Deep review consisting of:
    1. **Code inspection** (clean, genuine smart contract + app code — Anchor program structure, real PDA logic, tests, and no mock-only smoke and mirrors).
    2. **Founder-market fit** (clear problem statement, user empathy, realistic execution).
    3. **Live demo verification** (reproducible Devnet deployment + live app).
- **Demo Video Limit:** **Strictly under 3 minutes** (`< 3:00`).

### Sponsor Ecosystem & Builder Perks
- **Reported Perks:** **$2,500+ in builder perks per student** across ecosystem partners (**Solana, Solana Mobile, Supabase, ElevenLabs, Firecrawl, Vercel**).
- *Note on authenticated portal details:* Specific coupon/API-key redemption codes, exact internal rubric point weightings, and any private per-sponsor sub-bounty prompts live inside the authenticated participant dashboard at `hack.dev3pack.xyz` and should be checked directly in your logged-in portal before final submission.

---

## 2. Winning Patterns from 2025–2026 Solana Hackathons

### Notable Winners Analyzed

| Hackathon | Project | Placement / Track | Core Concept & Winning UX Pattern |
|---|---|---|---|
| **Dev3Pack Global Hackathon (Previous)** | **Afterlife** | 1st Place | Non-custodial Solana inheritance "dead man's switch." Winning UX: owners configure heirs via email and a check-in timer; non-crypto heirs claim via an email link without pre-existing wallet friction. |
| **Solana Mobile CLOCK IN (Nov 2026)** | **Sprouts** | Grand Prize ($30K) | Mobile DeFi micro-savings app that rounds up swaps and auto-allocates spare change into Kamino/Jupiter/SKR yield. Winning UX: "set-and-forget" consumer finance rather than complex DeFi dashboards. |
| **Solana Mobile Monolith (2026)** | **SeekerClaw** & **Backyard Finance** & **Kinlog** | Major Winners | *SeekerClaw* turns Seeker into a 24/7 AI AgentOS via Telegram/Discord; *Kinlog* gamifies fitness habits with AI motion recognition. Winning UX: mobile-native triggers (sensors, chat, voice) over desktop web forms. |
| **Colosseum Frontier (Jun 2026)** | **CrowdBrain** | Grand Champion ($30K) | Robotics DePIN crowdsourcing real-world teleoperation and training data. Winning pattern: connecting real-world off-chain data pipelines directly to verifiable on-chain incentives. |
| **Colosseum Agent (Mar 2026)** | **DegenDomeSolana**, **AgentOS**, **BlockHelix** | Top 3 | Autonomous agents managing scoped on-chain memory, local-first execution, and DeFi routing with strict guardrails. |
| **Colosseum Cypherpunk (Dec 2025)** | **Unruggable** | Grand Champion | Solana hardware wallet + companion app eliminating blind signing via human-readable transaction parsing and off-chain message signing. |
| **Colosseum Cypherpunk (Dec 2025)** | **MCPay** | Stablecoin Track Winner | Payment rail bridging Model Context Protocol (MCP) and HTTP `x402` micro-payments for zero-click agent API settlement. |
| **Colosseum Cypherpunk (Dec 2025)** | **Pythia** | University Award | Quantitative prediction market translating complex math models into crisp forecasting UX. |
| **Colosseum Breakout (Spring 2025)** | **Trepa** & **TypeX** | Consumer 1st & 2nd | *Trepa*: bite-sized mobile sentiment prediction; *TypeX*: in-keyboard crypto actions eliminating app switching. |

### 5 Repeatable Patterns That Win Judge Scores
1. **Eliminate Web3 Friction at the Edge:** Winners hide wallet/gas/ABI complexity behind familiar interactions (email claim links in *Afterlife*, round-ups in *Sprouts*, voice/chat in *SeekerClaw*, HTTP `402` in *MCPay*).
2. **Kill Blind Signing / Build Trust Visually:** Clear human-readable previews, deterministic hashes on-chain, and auditable off-chain evidence (*Unruggable*, *Pythia*).
3. **Real Anchor State Machines Pass Stage 2 Code Inspection:** Judges inspecting the repo look for proper PDA seed derivation, escrow custody, signer/ownership checks, overflow-safe arithmetic (`checked_add`/`checked_sub`), and passing `anchor test` suites — not a single empty "hello world" counter.
4. **Bridging Web2 Data / AI to Solana Settlement:** Combining live web/AI APIs (Firecrawl, ElevenLabs) with Supabase realtime state and Solana Devnet escrow creates a "magic" 3-minute demo that feels like a finished startup ready for *The Bridge Accelerator*.
5. **Dual-Track Leverage (Solana + Solana Mobile):** Shipping an Expo React Native + MWA client (or responsive mobile-first app with MWA support) unlocks both the **$10,000+ Best App Overall** and **Solana Seeker** prize pools with one Anchor backend.

---

## 3. Side-by-Side Comparison of the 5 Project Ideas

| # | Project Name | Target Track(s) | Anchor Program Complexity | Sponsor Integrations | Solo 36h Feasibility | Demo "Wow" Factor |
|---|---|---|---|---|---|---|
| **1** | **ClaimGuard AI** | Best App Overall ($10K+) | Medium (3 PDAs, 4 instructions, escrow vault) | **Firecrawl** + **ElevenLabs** + **Supabase** | **High** (Next.js + API routes + Anchor) | **Very High** — live URL scrape verifies bug/bounty & triggers spoken payout |
| **2** | **SeekerVoice Pay** | **Best Mobile App (Seeker)** + Best Overall | Medium (3 PDAs, time-window cap math) | **Solana Mobile (MWA)** + **ElevenLabs** + **Supabase** | **Medium-High** (Expo Dev Client + MWA on Android emulator/device) | **Very High** — speak a payment, AI reads back anti-blind-sign summary, biometric sign |
| **3** | **SignalLedger** | Best App Overall ($10K+) | Medium-High (Market + Vault + Position PDAs, proportional payout) | **Firecrawl** + **Supabase** (+ optional ElevenLabs) | **High** (Clean web dashboard + Firecrawl `/extract`) | **High** — bet on real web events resolved automatically by archived Firecrawl proofs |
| **4** | **PulseAnchor** | **Best Mobile App (Seeker)** + Best Overall | Medium (Profile + Commitment + SlashPool PDAs) | **Solana Mobile (MWA)** + **Firecrawl** + **ElevenLabs** + **Supabase** | **Medium-High** (Expo or mobile PWA + MWA) | **High** — paste any docs URL, listen to AI audio brief, pass voice quiz to unlock SOL stake |
| **5** | **AgentToll (`x402`-Anchor)** | Best App Overall ($10K+) | Medium-High (Provider + ClientEscrow + Ed25519 voucher replay protection) | **Firecrawl** + **ElevenLabs** + **Supabase** | **High** (SDK/middleware + Next.js interactive playground) | **Very High** — live HTTP `402` API meter paying per Firecrawl scrape & ElevenLabs audio clip |

---

## 4. Deep-Dive on Each Project Idea

---

### Idea 1: ClaimGuard AI — Verifiable Web-to-Onchain Micro-Bounty Escrow

#### Problem It Solves
Open-source maintainers, documentation teams, and Web3 protocols want to post small bounties ($10–$200 in SOL) for concrete web-verifiable outcomes (e.g., *"Fix broken link on docs page"*, *"Ship merged PR closing Issue #84"*, *"Publish verified benchmark post"*). Today, payouts require manual maintainer review, and bounty hunters risk never getting paid. Conversely, bounty creators waste time triaging invalid claims.

#### Anchor 1.2.2 PDA & Account Architecture
Program: `claimguard_escrow` (deployed to Devnet via Anchor 1.2.2)
- **`BountyConfig` PDA** (`seeds = [b"bounty", creator.key().as_ref(), &bounty_id.to_le_bytes()]`, `bump`):
  - `creator: Pubkey`
  - `bounty_id: u64`
  - `reward_lamports: u64`
  - `target_url_hash: [u8; 32]` (SHA-256 of canonical target URL)
  - `rule_hash: [u8; 32]` (SHA-256 of JSON verification criteria)
  - `verifier: Pubkey` (authorized backend attestation signer)
  - `status: BountyStatus` (`Open`, `Paid`, `Cancelled`)
  - `expires_at: i64`
  - `bump: u8`
- **`EscrowVault` PDA** (`seeds = [b"vault", bounty.key().as_ref()]`, `bump`):
  - System-account PDA or program-owned vault holding `reward_lamports`.
- **`ClaimRecord` PDA** (`seeds = [b"claim", bounty.key().as_ref(), hunter.key().as_ref()]`, `bump`):
  - `bounty: Pubkey`
  - `hunter: Pubkey`
  - `proof_url_hash: [u8; 32]`
  - `evidence_sha256: [u8; 32]` (SHA-256 of Firecrawl Markdown snapshot)
  - `submitted_at: i64`
  - `paid: bool`
  - `bump: u8`
- **Instructions:**
  1. `create_bounty(bounty_id, reward_lamports, target_url_hash, rule_hash, expires_at)` — initializes `BountyConfig` and transfers SOL into `EscrowVault`.
  2. `submit_claim(proof_url_hash)` — hunter opens `ClaimRecord` PDA.
  3. `verify_and_payout(evidence_sha256)` — requires `verifier` signer (`has_one = verifier`), asserts `status == Open`, marks `Paid`, and transfers `reward_lamports` from `EscrowVault` PDA to `hunter` using `checked_sub`/PDA signer seeds.
  4. `cancel_expired()` — after `expires_at`, `creator` reclaims escrowed SOL.

#### Sponsor Integration
- **Firecrawl:** When a hunter submits a proof URL (e.g., a GitHub PR/issue URL or live webpage), the Next.js API route calls Firecrawl `/scrape` + `/extract` to fetch clean Markdown and structured verification fields (e.g., `is_merged: true`, `contains_string: "fixed"`). It hashes the canonical Markdown into `evidence_sha256` and triggers `verify_and_payout`.
- **ElevenLabs:** Generates instant spoken voice status briefings (*"ClaimGuard verified PR #14 via Firecrawl snapshot `9f3a...`. Releasing 0.5 SOL to hunter wallet."*) and supports an optional voice-input prompt ("Create a 0.2 SOL bounty for fixing...") using ElevenLabs Speech-to-Text / TTS.
- **Supabase:** Stores full bounty descriptions, Firecrawl Markdown evidence snapshots (linked by `evidence_sha256`), and streams live status updates to the frontend via Supabase Realtime.

#### Realistic 36-Hour Solo Build Plan
- **Hours 0–8 (Fri Night / Sat Morning):** Scaffold Anchor 1.2.2 workspace (`anchor init claimguard`), implement the 3 PDAs and 4 instructions with `checked_add`/`checked_sub`, write comprehensive TypeScript tests in `tests/claimguard.ts`, and verify with `anchor test` + deploy to Devnet.
- **Hours 8–18 (Sat Daytime):** Build Next.js App Router frontend + Supabase schema (`bounties`, `claims`, `evidence_snapshots`) + API routes for Firecrawl `/scrape` + deterministic rule evaluator + verifier keypair signing `verify_and_payout`.
- **Hours 18–26 (Sat Night / Sun Morning):** Integrate ElevenLabs TTS audio player for verification briefings, `@solana/web3.js` + `@coral-xyz/anchor` wallet adapter UI, and live Markdown diff/evidence modal.
- **Hours 26–32 (Sun Afternoon):** End-to-end Devnet dry run (create real GitHub/test-page bounty, trigger claim, verify via Firecrawl, play ElevenLabs audio, confirm Solana Explorer tx), polish UI, and audit `README.md`.
- **Hours 32–36 (Sun Pre-Deadline):** Record & edit crisp `< 2:45` demo video showing live Devnet tx + code walkthrough, submit on `hack.dev3pack.xyz` / `dapp.ing`.

---

### Idea 2: SeekerVoice Pay — Anti-Blind-Sign Voice Allowances for Solana Mobile

#### Problem It Solves
Two huge barriers block mainstream mobile crypto adoption: (1) typing/pasting 44-character Base58 addresses on a phone, and (2) **blind signing** (the exact vulnerability *Unruggable* tackled to win Cypherpunk). Students, families, and mobile-first users want to manage spending allowances and send payments by voice, while hearing an explicit, tamper-checked spoken breakdown before biometric signing on Solana Seeker.

#### Anchor 1.2.2 PDA & Account Architecture
Program: `seeker_voice_pay` (deployed to Devnet via Anchor 1.2.2)
- **`AllowanceVault` PDA** (`seeds = [b"allowance", owner.key().as_ref(), delegate.key().as_ref()]`, `bump`):
  - `owner: Pubkey` (parent/treasury/main wallet)
  - `delegate: Pubkey` (mobile hot key / Seeker device key)
  - `period_cap: u64` (max lamports per rolling window)
  - `spent_in_period: u64`
  - `period_seconds: i64`
  - `period_start: i64`
  - `is_frozen: bool`
  - `bump: u8`
- **`VaultTreasury` PDA** (`seeds = [b"treasury", allowance_vault.key().as_ref()]`, `bump`):
  - Holds escrowed SOL for the allowance.
- **`ContactAlias` PDA** (`seeds = [b"alias", owner.key().as_ref(), &alias_hash]`, `bump`):
  - `owner: Pubkey`
  - `recipient: Pubkey`
  - `alias_label: [u8; 32]`
  - `bump: u8`
  - *Security purpose:* Ensures voice command `"Send 0.1 SOL to Maya"` resolves strictly to an **on-chain verified alias PDA**, preventing off-chain address-poisoning attacks.
- **Instructions:**
  1. `create_allowance(period_cap, period_seconds, initial_deposit)`
  2. `register_alias(alias_hash, alias_label, recipient)`
  3. `spend_by_alias(amount)` — signed by `delegate`, checks `!is_frozen`, rolls window if `Clock::get()?.unix_timestamp >= period_start.checked_add(period_seconds)`, validates `spent_in_period.checked_add(amount) <= period_cap`, transfers `amount` from `VaultTreasury` PDA to `ContactAlias.recipient`.
  4. `toggle_freeze()` / `top_up(amount)` / `close_allowance()` — `owner` only.

#### Sponsor Integration
- **Solana Mobile (MWA + Expo Dev Client):** Built in React Native (Expo with `expo-dev-client` + `@solana-mobile/mobile-wallet-adapter-protocol-web3js`) targeting Android / Solana Seeker Seed Vault biometric approval.
- **ElevenLabs:**
  1. **Voice Command Parsing + TTS Guardrail:** User taps mic and speaks *"Send 0.1 SOL to Maya"*. Backend transcribes + matches on-chain `ContactAlias`, then ElevenLabs TTS speaks an unmistakable pre-sign guardrail: *"Sending 0.1 SOL from your daily allowance to Maya, wallet 7xK9... Remaining today: 0.4 SOL. Approve in your wallet."*
  2. Immediately invokes MWA `transact()` so the user approves with biometrics.
- **Supabase:** Stores encrypted voice-receipt audit trails, contact metadata, and Realtime notifications when a `delegate` spends from an `owner`'s allowance.

#### Realistic 36-Hour Solo Build Plan
- **Hours 0–8:** Write & test `seeker_voice_pay` in Anchor 1.2.2 (all 3 PDAs, `Clock` window rollover tests, alias spoofing negative tests, `checked_add` cap tests); deploy to Devnet.
- **Hours 8–18:** Scaffold Expo React Native app (`expo-dev-client`) with MWA polyfills (`react-native-get-random-values`, `buffer`), connect Phantom/Mock MWA wallet on Android emulator/physical phone, and wire Anchor client calls (`create_allowance`, `register_alias`, `spend_by_alias`).
- **Hours 18–26:** Add backend endpoint (Next.js/Edge or Node) wrapping ElevenLabs STT/TTS for voice-to-intent and spoken anti-blind-sign confirmation + Supabase Realtime spending feed.
- **Hours 26–32:** Polish mobile UI (big thumb-friendly allowance gauge, instant freeze toggle, alias chips, audio waveform) and test full voice-to-MWA-to-Devnet transaction flow on Android.
- **Hours 32–36:** Record `< 2:45` screen-recorded phone demo + Solana Explorer proof, write README, submit to **Best Mobile App (Solana Mobile)** and **Best App Overall**.

---

### Idea 3: SignalLedger — Firecrawl-Resolved Web Prediction & Fact Markets

#### Problem It Solves
Consumer prediction markets (like Breakout winner *Trepa* and Cypherpunk winner *Pythia*) are addictive, but creating markets on concrete real-world web milestones (*"Will Anchor release v1.3.0 on GitHub before Dec 15?"*, *"Will SOL TVL on DefiLlama exceed $X?"*, *"Will candidate X's official page publish policy Y?"*) usually depends on slow human dispute resolution. By anchoring Firecrawl's deterministic web extraction directly to Solana market resolution, markets settle in seconds with inspectable Markdown proof.

#### Anchor 1.2.2 PDA & Account Architecture
Program: `signalledger_market` (deployed to Devnet via Anchor 1.2.2)
- **`Market` PDA** (`seeds = [b"market", creator.key().as_ref(), &market_id.to_le_bytes()]`, `bump`):
  - `creator: Pubkey`
  - `oracle: Pubkey`
  - `market_id: u64`
  - `source_url_hash: [u8; 32]`
  - `predicate_hash: [u8; 32]` (hash of structured JSON condition)
  - `resolve_after: i64`
  - `yes_pool: u64`
  - `no_pool: u64`
  - `resolved: bool`
  - `outcome_yes: bool`
  - `evidence_sha256: [u8; 32]`
  - `bump: u8`
- **`MarketVault` PDA** (`seeds = [b"vault", market.key().as_ref()]`, `bump`):
  - Escrows all YES + NO staked lamports.
- **`Position` PDA** (`seeds = [b"pos", market.key().as_ref(), bettor.key().as_ref()]`, `bump`):
  - `market: Pubkey`
  - `bettor: Pubkey`
  - `yes_stake: u64`
  - `no_stake: u64`
  - `claimed: bool`
  - `bump: u8`
- **Instructions:**
  1. `create_market(market_id, source_url_hash, predicate_hash, resolve_after)`
  2. `place_bet(side_yes: bool, amount: u64)` — updates `Position` and `Market` pools via `checked_add`.
  3. `resolve_market(outcome_yes: bool, evidence_sha256: [u8; 32])` — requires `oracle` signer and `Clock::get()?.unix_timestamp >= resolve_after`.
  4. `claim_payout()` — calculates pro-rata share `(winning_user_stake as u128 * total_pool as u128 / winning_pool as u128) as u64` safely, marks `claimed = true`, transfers from `MarketVault` PDA.

#### Sponsor Integration
- **Firecrawl:** Powers both market creation (validating the target URL is crawlable and previewing extractable JSON fields) and automated resolution (running `/scrape` + `/extract` at `resolve_after`, computing `evidence_sha256` from the exact Markdown snapshot, and submitting `resolve_market`).
- **Supabase:** Stores human-readable market titles, Firecrawl JSON predicate schemas, full archived Markdown resolution proofs (verifiable by anyone re-hashing the text against on-chain `evidence_sha256`), and Realtime live odds updates.
- **ElevenLabs (Optional Bonus):** Plays a concise 20-second audio recap of the Firecrawl evidence when a user opens a resolved market.

#### Realistic 36-Hour Solo Build Plan
- **Hours 0–9:** Build & unit-test `signalledger_market` in Anchor 1.2.2 (including `u128` overflow-safe pro-rata payout tests, zero-winner edge cases, double-claim prevention); deploy to Devnet.
- **Hours 9–18:** Build Supabase tables (`markets`, `positions_cache`, `resolution_proofs`) and Next.js backend Firecrawl `/extract` resolver endpoint with SHA-256 hashing.
- **Hours 18–26:** Build sleek frontend with live YES/NO odds bars, one-click Devnet staking via `@coral-xyz/anchor`, and a "Verify Proof" drawer comparing the Supabase Markdown SHA-256 directly to the on-chain `Market.evidence_sha256`.
- **Hours 26–32:** Seed 4–5 live Devnet markets (e.g., GitHub repo stats, live status pages) and test one full create → bet → resolve → claim lifecycle end-to-end.
- **Hours 32–36:** Record `< 2:45` demo showing live resolution from a real webpage change, polish README, and submit.

---

### Idea 4: PulseAnchor — Mobile "Listen, Learn & Stake" Accountability Protocol

#### Problem It Solves
Students and developers bookmark hundreds of technical docs, whitepapers, and Solana tutorials they never read. Inspired by *Sprouts* (micro-stakes) and *Kinlog* (mobile habit verification), PulseAnchor lets mobile users stake a small SOL commitment on reading/mastering a real web article before a deadline—turning any URL into a commute-friendly podcast + voice/tap comprehension quiz. Pass and keep your stake + earn slashed-pool XP; miss the deadline and your stake goes to streak keepers.

#### Anchor 1.2.2 PDA & Account Architecture
Program: `pulse_anchor` (deployed to Devnet via Anchor 1.2.2)
- **`LearnerProfile` PDA** (`seeds = [b"learner", user.key().as_ref()]`, `bump`):
  - `user: Pubkey`
  - `streak: u32`
  - `completed_count: u32`
  - `xp: u64`
  - `bump: u8`
- **`StudyCommitment` PDA** (`seeds = [b"study", user.key().as_ref(), &commit_id.to_le_bytes()]`, `bump`):
  - `user: Pubkey`
  - `commit_id: u64`
  - `article_url_hash: [u8; 32]`
  - `stake_lamports: u64`
  - `deadline_ts: i64`
  - `status: CommitStatus` (`Active`, `Completed`, `Slashed`)
  - `bump: u8`
- **`StakeVault` PDA** (`seeds = [b"stake_vault", commitment.key().as_ref()]`, `bump`) & **`SlashRewardPool` PDA** (`seeds = [b"slash_pool"]`, `bump`):
  - `StakeVault` holds the active commitment; `SlashRewardPool` collects forfeited stakes and funds bonus rewards.
- **Instructions:**
  1. `init_learner()`
  2. `create_commitment(commit_id, article_url_hash, stake_lamports, deadline_ts)` — locks SOL in `StakeVault`.
  3. `complete_commitment()` — requires `verifier` co-signer (attesting quiz passed before `deadline_ts`), returns `stake_lamports` to `user`, increments `streak` & `xp` with `checked_add`, optionally pays small bonus from `SlashRewardPool`.
  4. `slash_expired()` — permissionless crank after `deadline_ts` moves `stake_lamports` into `SlashRewardPool` and resets `streak` if desired.

#### Sponsor Integration
- **Firecrawl:** Paste any docs/blog URL (e.g., `solana.com/docs/...`) → Firecrawl scrapes clean Markdown, strips nav clutter, and builds a 3-minute script + 3 verification questions.
- **ElevenLabs:** Converts the Firecrawl Markdown summary into natural, studio-grade MP3 audio cached in Supabase Storage so users can listen on their phone during a walk/commute.
- **Solana Mobile (MWA):** Expo React Native mobile app where students stake 0.05 SOL via MWA / Seeker Seed Vault, listen to the ElevenLabs audio lesson, pass the 3-question check, and unlock their stake on Devnet.
- **Supabase:** Stores scraped summaries, generated MP3 audio files (Supabase Storage), quiz validation, and global student streak leaderboards.

#### Realistic 36-Hour Solo Build Plan
- **Hours 0–8:** Implement and test `pulse_anchor` in Anchor 1.2.2 (`anchor test` covering stake, complete before deadline, slash after deadline, overflow checks); deploy to Devnet.
- **Hours 8–16:** Build backend pipeline: URL → Firecrawl `/scrape` → concise summary + 3-question JSON → ElevenLabs TTS → upload MP3 to Supabase Storage.
- **Hours 16–26:** Build Expo React Native mobile UI (URL input, audio player with progress bar, 3-tap quiz, MWA stake & claim buttons, streak leaderboard).
- **Hours 26–32:** End-to-end test on Android emulator/device against Devnet; verify slash crank + reward claim.
- **Hours 32–36:** Record `< 2:45` mobile demo showing pasting a live Solana doc URL, listening to the ElevenLabs brief, passing the quiz, and reclaiming the SOL stake.

---

### Idea 5: AgentToll (`x402`-Anchor) — Prepaid Batch-Settled API Metering for AI & Web Tools

#### Problem It Solves
Inspired by Colosseum Cypherpunk Stablecoin winner *MCPay*, AI agents and indie builders want pay-per-call access to expensive APIs (like Firecrawl web scraping and ElevenLabs voice synthesis) **without** monthly subscriptions, credit cards, or waiting 400ms+ for an on-chain Solana transaction on every single HTTP request. AgentToll lets users deposit SOL once into an Anchor escrow PDA and pay per API call via signed off-chain micro-vouchers (`HTTP 402`), which batch-settle on-chain.

#### Anchor 1.2.2 PDA & Account Architecture
Program: `agent_toll` (deployed to Devnet via Anchor 1.2.2)
- **`ProviderPool` PDA** (`seeds = [b"provider", authority.key().as_ref()]`, `bump`):
  - `authority: Pubkey`
  - `treasury: Pubkey`
  - `unit_price_lamports: u64`
  - `total_settled: u64`
  - `bump: u8`
- **`ClientEscrow` PDA** (`seeds = [b"client_escrow", provider.key().as_ref(), client.key().as_ref()]`, `bump`):
  - `provider: Pubkey`
  - `client: Pubkey`
  - `deposited_lamports: u64`
  - `settled_lamports: u64`
  - `highest_nonce: u64` (strictly monotonic replay protection)
  - `withdraw_unlock_ts: i64` (grace window preventing front-run withdrawals)
  - `bump: u8`
- **Instructions:**
  1. `register_provider(unit_price_lamports)`
  2. `deposit(amount)` — client tops up `ClientEscrow` PDA.
  3. `settle_voucher(cumulative_amount: u64, nonce: u64)` — paired with a Solana `Ed25519Program` instruction in the same transaction (inspected via `Instructions` sysvar) verifying `client`'s signature over `(provider, escrow, cumulative_amount, nonce)`; asserts `nonce > highest_nonce` and `cumulative_amount >= settled_lamports`, computes `delta = cumulative_amount.checked_sub(settled_lamports)`, transfers `delta` to `provider.treasury`.
  4. `request_withdraw()` & `finalize_withdraw()` — time-locked withdrawal of unspent `deposited_lamports - settled_lamports`.

#### Sponsor Integration
- **Firecrawl & ElevenLabs (Live Metered Endpoints):** The app exposes two real HTTP `402`-protected endpoints:
  - `POST /api/toll/scrape` (proxies **Firecrawl** `/scrape`, costs 1 credit unit)
  - `POST /api/toll/speak` (proxies **ElevenLabs** TTS, costs 2 credit units)
  Without a valid signed voucher header (`X-AgentToll-Voucher`), the server returns `402 Payment Required` with the exact `ProviderPool` + `ClientEscrow` details. With a signed voucher, it returns the live Markdown or MP3 stream immediately (`< 1s`), then batch-settles on Devnet!
- **Supabase:** Tracks off-chain voucher nonces, cumulative spend receipts, per-endpoint latency/usage charts, and one-click "Settle Batch to Solana" audit logs.

#### Realistic 36-Hour Solo Build Plan
- **Hours 0–10:** Build `agent_toll` in Anchor 1.2.2, including Solana `sysvar::instructions` Ed25519 signature verification for trustless off-chain vouchers + replay protection tests in `anchor test`; deploy to Devnet.
- **Hours 10–18:** Build Next.js `402` middleware + Supabase voucher ledger + live `/api/toll/scrape` (Firecrawl) and `/api/toll/speak` (ElevenLabs) endpoints.
- **Hours 18–26:** Build developer playground UI: connect wallet → deposit 0.1 SOL into `ClientEscrow` → click "Call Firecrawl (0.001 SOL)" or "Call ElevenLabs (0.002 SOL)" multiple times with instant off-chain voucher signing → click "Batch Settle 5 Calls in 1 Solana Tx".
- **Hours 26–32:** Add curl/TypeScript SDK snippet box so judges can see how any AI agent plugs into it, run full Devnet verification.
- **Hours 32–36:** Record `< 2:45` demo showing `402` rejection → deposit → 5 instant metered Firecrawl/ElevenLabs calls → single batch settlement tx on Solana Explorer.

---

## 5. Strategic Recommendation for a Solo Builder on Fedora 44

Given your local setup (Linux Fedora 44, Rust `1.100.0`, Solana CLI `4.4.1` on `devnet`, Anchor `1.2.2`) and a **~36-hour sprint ending Sunday, Nov 29, 2026**:

1. **If you want the highest probability of a prize (Best Mobile App — Solana Seeker):** Build **Idea 2 (`SeekerVoice Pay`)** or **Idea 4 (`PulseAnchor`)**. Solana Mobile tracks typically have far fewer submissions than the main web track (e.g., ~400–470 in dedicated Solana Mobile hackathons vs. 1,500–2,800+ in general tracks), and your project remains eligible for **Best App Overall ($10K+)** simultaneously. *Verify early (Hour 8) that your local Android emulator or physical Android phone pairs smoothly with Expo Dev Client + MWA on Fedora.*
2. **If you want zero Android build risk and maximum web/AI polish:** Build **Idea 1 (`ClaimGuard AI`)** or **Idea 5 (`AgentToll`)**. Both run 100% in Next.js + Anchor Devnet, deeply showcase **all three** software sponsors (**Firecrawl + ElevenLabs + Supabase**), have crystal-clear Anchor PDA escrows for Stage 2 code inspection, and produce an unforgettable `< 3-minute` demo.

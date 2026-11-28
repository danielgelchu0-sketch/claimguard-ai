# ClaimGuard AI — 2.5-Minute Hackathon Demo Script

**Target Duration:** `2:25` (strictly under the 3:00 Dev3Pack limit)  
**Setup Before Recording:**
1. Start the app: `cd app && npm run dev`
2. Open `http://localhost:3000` in Brave with **Phantom** unlocked and set to **Solana Devnet** (funded with 1–2 Devnet SOL).
3. Keep a second browser tab ready on Solana Explorer: `https://explorer.solana.com/address/FoMoZrV1KYRMWth1XzVrktD6m8Y4ToujeMNj9qS7MB2o?cluster=devnet`.
4. Ensure your system audio/speakers are audible so the ElevenLabs spoken briefing is captured in the recording.

---

## Shot-by-Shot Script

### `0:00 – 0:25` | Hook & Problem
- **Screen:** Show the ClaimGuard AI dashboard (`http://localhost:3000`), pointing out the green **Solana Devnet** badge, live Sponsor Integration Status pills (**Firecrawl**, **ElevenLabs**, **Supabase**, **Verifier**), and the deployed Program ID link.
- **Say:** *"Open-source and Web3 micro-bounties fail because maintainers waste hours reviewing claims manually and hunters risk never getting paid. ClaimGuard AI fixes this with a trustless web-to-onchain escrow on Solana Devnet."*

### `0:25 – 1:05` | Create a Live Devnet Bounty Escrow
- **Click:**
  1. Click **WalletMultiButton** (top right) -> connect **Phantom**.
  2. Click the **"Example.com Proof"** (or **"Solana Docs Check"**) button under **1-Click Demo Presets** on the left panel.
  3. Point out the **Target URL**, **Condition** (`contains: "Example Domain"`), **0.01 SOL** reward, and **Deadline**.
  4. Click **"Lock Bounty Escrow on Devnet"** and approve the transaction in Phantom.
- **Say:** *"With one click, Anchor's `create_bounty` locks 0.01 SOL into a deterministic PDA vault alongside the immutable SHA-256 hash of our target URL and expiration timestamp."*
- **Click:** Point to the new bounty card appearing in the **Live Bounty & Proof Feed** on the right and click **Create Tx** briefly (or show it in Explorer) to prove it's live on Devnet.

### `1:05 – 1:50` | Live Firecrawl Verification + Atomic Payout + ElevenLabs Audio
- **Click:**
  1. On the newly created Open Escrow card, click **"Verify & Claim 0.01 SOL"**.
  2. Wait ~2–3 seconds while `/api/verify` scrapes the live URL via **Firecrawl**, evaluates the condition, hashes the Markdown snapshot, signs `verify_and_claim`, settles SOL on Devnet, and plays the **ElevenLabs** audio briefing!
- **Say (pause briefly while ElevenLabs speaks!):** *"ClaimGuard just scraped the live webpage with Firecrawl, hashed the canonical Markdown proof, verified the URL hash inside our Anchor program, and atomically transferred the 0.01 SOL from the PDA vault—while ElevenLabs reads the audit summary aloud."*
- **Click:** Highlight the card's transition to **Verified & Paid**, the stored **On-Chain SHA-256 Proof** hash + Markdown excerpt, and click **Claim Tx** to show the confirmed Devnet transaction on Solana Explorer.

### `1:50 – 2:25` | Smart Contract Safety & Close
- **Screen:** Briefly switch to VS Code / terminal showing `programs/claimguard/src/instructions/verify_and_claim.rs` and `tests/claimguard.ts` (all 4 tests passing) or the Solana Explorer program tab.
- **Say:** *"Under the hood, ClaimGuard runs on Anchor 1.2.2 with checked arithmetic, strict signer and URL-hash checks, and automatic `refund_expired` protection if a deadline passes unclaimed. That's ClaimGuard AI—verifiable web work settled trustlessly on Solana."*

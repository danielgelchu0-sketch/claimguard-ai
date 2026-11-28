use anchor_lang::prelude::*;

use crate::constants::MAX_CONDITION_LEN;

/// Lifecycle state of a ClaimGuard bounty escrow.
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug, PartialEq, Eq, InitSpace)]
pub enum BountyStatus {
    Open,
    Claimed,
    Refunded,
}

/// On-chain escrow configuration and verification record for a web-verified bounty.
/// Derived deterministically from `[b"bounty", creator, bounty_id.to_le_bytes()]`.
#[account]
#[derive(InitSpace)]
pub struct BountyEscrow {
    /// Wallet that funded the bounty and can reclaim funds after expiration.
    pub creator: Pubkey,
    /// Creator-scoped numeric identifier enabling multiple bounties per wallet.
    pub bounty_id: u64,
    /// Optional fixed claimant; `None` allows any claimant attested by `verifier`.
    pub recipient: Option<Pubkey>,
    /// Authorized off-chain attestation signer (ClaimGuard Firecrawl verifier).
    pub verifier: Pubkey,
    /// Escrowed SOL reward in lamports.
    pub reward_lamports: u64,
    /// SHA-256 hash of the canonical target URL to be scraped/verified.
    pub target_url_hash: [u8; 32],
    /// Human-readable proof condition enforced by the verifier (<= 200 UTF-8 bytes).
    #[max_len(MAX_CONDITION_LEN)]
    pub condition: String,
    /// Unix timestamp (seconds) after which claims are blocked and refunds open.
    pub expires_at: i64,
    /// Current escrow lifecycle status.
    pub status: BountyStatus,
    /// Wallet that received the payout once verified.
    pub claimant: Option<Pubkey>,
    /// SHA-256 hash of the verified Firecrawl Markdown snapshot / proof payload.
    pub proof_hash: [u8; 32],
    /// Unix timestamp when the bounty was verified and paid.
    pub claimed_at: Option<i64>,
    /// Canonical bump for `BountyEscrow` PDA.
    pub bump: u8,
    /// Canonical bump for `EscrowVault` PDA.
    pub vault_bump: u8,
}

#[event]
pub struct BountyCreated {
    pub bounty: Pubkey,
    pub creator: Pubkey,
    pub bounty_id: u64,
    pub reward_lamports: u64,
    pub verifier: Pubkey,
    pub recipient: Option<Pubkey>,
    pub target_url_hash: [u8; 32],
    pub expires_at: i64,
}

#[event]
pub struct BountyClaimed {
    pub bounty: Pubkey,
    pub claimant: Pubkey,
    pub verifier: Pubkey,
    pub reward_lamports: u64,
    pub proof_hash: [u8; 32],
    pub claimed_at: i64,
}

#[event]
pub struct BountyRefunded {
    pub bounty: Pubkey,
    pub creator: Pubkey,
    pub reward_lamports: u64,
    pub refunded_at: i64,
}

pub mod constants;
pub mod error;
pub mod instructions;
pub mod state;

use anchor_lang::prelude::*;

pub use constants::*;
pub use error::*;
pub use instructions::*;
pub use state::*;

declare_id!("FoMoZrV1KYRMWth1XzVrktD6m8Y4ToujeMNj9qS7MB2o");

/// ClaimGuard AI — Trustless Web-to-Onchain Bounty Escrow on Solana.
///
/// Escrows SOL rewards in deterministic PDA vaults and releases payouts atomically
/// only when an authorized off-chain Firecrawl verifier attests a matching URL hash
/// and non-empty cryptographic proof hash before the bounty's expiration timestamp.
#[program]
pub mod claimguard {
    use super::*;

    /// Initializes a `BountyEscrow` PDA and transfers `reward_lamports` from `creator`
    /// into the deterministic `EscrowVault` PDA.
    pub fn create_bounty(
        ctx: Context<CreateBounty>,
        bounty_id: u64,
        reward_lamports: u64,
        target_url_hash: [u8; 32],
        condition: String,
        expires_at: i64,
        recipient: Option<Pubkey>,
        verifier: Pubkey,
    ) -> Result<()> {
        crate::instructions::create_bounty::handle_create_bounty(
            ctx,
            bounty_id,
            reward_lamports,
            target_url_hash,
            condition,
            expires_at,
            recipient,
            verifier,
        )
    }

    /// Validates the authorized `verifier` signature, checks `verified_url_hash`
    /// against `bounty.target_url_hash` and `proof_hash != [0; 32]`, and atomically
    /// transfers the escrowed SOL from the vault PDA to `claimant`.
    pub fn verify_and_claim(
        ctx: Context<VerifyAndClaim>,
        proof_hash: [u8; 32],
        verified_url_hash: [u8; 32],
    ) -> Result<()> {
        crate::instructions::verify_and_claim::handle_verify_and_claim(
            ctx,
            proof_hash,
            verified_url_hash,
        )
    }

    /// Allows the original `creator` to reclaim escrowed SOL from the vault PDA
    /// after `bounty.expires_at` has elapsed without a valid claim.
    pub fn refund_expired(ctx: Context<RefundExpired>) -> Result<()> {
        crate::instructions::refund_expired::handle_refund_expired(ctx)
    }
}

use anchor_lang::prelude::*;

#[error_code]
pub enum ClaimGuardError {
    #[msg("Reward must be at least 0.001 SOL (1,000,000 lamports)")]
    RewardTooSmall,

    #[msg("Expiration timestamp must be strictly in the future")]
    InvalidExpiration,

    #[msg("Condition description cannot be empty or exceed 200 bytes")]
    InvalidCondition,

    #[msg("Target URL SHA-256 hash cannot be all zeros")]
    InvalidTargetUrlHash,

    #[msg("Verifier public key cannot be the default pubkey")]
    InvalidVerifier,

    #[msg("Bounty is no longer open")]
    BountyNotOpen,

    #[msg("Bounty has expired and can no longer be claimed")]
    BountyExpired,

    #[msg("Bounty has not expired yet and cannot be refunded")]
    BountyNotExpired,

    #[msg("Only the authorized verifier can attest and release this bounty")]
    UnauthorizedVerifier,

    #[msg("Claimant does not match the designated bounty recipient")]
    UnauthorizedClaimant,

    #[msg("Only the bounty creator can reclaim an expired bounty")]
    UnauthorizedCreator,

    #[msg("Claimant cannot be the default pubkey")]
    InvalidClaimant,

    #[msg("Cryptographic proof hash cannot be all zeros")]
    InvalidProofHash,

    #[msg("Verified target URL hash does not match the bounty's target URL hash")]
    UrlHashMismatch,

    #[msg("Escrow vault has insufficient lamports for payout")]
    InsufficientVaultBalance,

    #[msg("Arithmetic overflow or underflow detected")]
    ArithmeticOverflow,
}

use anchor_lang::prelude::*;

/// PDA seed prefix for `BountyEscrow` accounts.
#[constant]
pub const BOUNTY_SEED: &[u8] = b"bounty";

/// PDA seed prefix for `EscrowVault` system accounts holding locked SOL.
#[constant]
pub const VAULT_SEED: &[u8] = b"vault";

/// Maximum UTF-8 byte length for the expected proof condition string.
pub const MAX_CONDITION_LEN: usize = 200;

/// Minimum bounty reward in lamports (0.001 SOL) so the 0-byte vault PDA
/// always exceeds Solana's rent-exempt minimum while funded.
#[constant]
pub const MIN_BOUNTY_LAMPORTS: u64 = 1_000_000;

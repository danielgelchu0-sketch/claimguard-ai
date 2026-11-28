pub mod create_bounty;
pub mod refund_expired;
pub mod verify_and_claim;

pub use create_bounty::*;
pub use refund_expired::*;
pub use verify_and_claim::*;

use anchor_lang::prelude::*;
use anchor_lang::system_program;

use crate::constants::VAULT_SEED;

/// Transfers `amount` lamports from a `BountyEscrow`'s deterministic vault PDA
/// to `destination` using PDA signer seeds.
pub fn transfer_from_vault<'info>(
    system_program_id: Pubkey,
    vault: AccountInfo<'info>,
    destination: AccountInfo<'info>,
    bounty_key: Pubkey,
    vault_bump: u8,
    amount: u64,
) -> Result<()> {
    let vault_seeds: &[&[u8]] = &[VAULT_SEED, bounty_key.as_ref(), &[vault_bump]];
    let signer_seeds: &[&[&[u8]]] = &[vault_seeds];

    let cpi_ctx = CpiContext::new_with_signer(
        system_program_id,
        system_program::Transfer {
            from: vault,
            to: destination,
        },
        signer_seeds,
    );
    system_program::transfer(cpi_ctx, amount)
}

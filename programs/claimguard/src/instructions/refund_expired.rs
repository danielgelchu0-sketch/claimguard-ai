use anchor_lang::prelude::*;

use crate::{
    constants::{BOUNTY_SEED, VAULT_SEED},
    error::ClaimGuardError,
    instructions::transfer_from_vault,
    state::{BountyEscrow, BountyRefunded, BountyStatus},
};

#[derive(Accounts)]
pub struct RefundExpired<'info> {
    /// Original bounty creator reclaiming expired escrow funds.
    #[account(
        mut,
        constraint = creator.key() == bounty.creator @ ClaimGuardError::UnauthorizedCreator
    )]
    pub creator: Signer<'info>,

    /// Bounty state account being marked as refunded.
    #[account(
        mut,
        seeds = [BOUNTY_SEED, bounty.creator.as_ref(), &bounty.bounty_id.to_le_bytes()],
        bump = bounty.bump
    )]
    pub bounty: Account<'info, BountyEscrow>,

    /// Escrowed SOL vault PDA associated with `bounty`.
    #[account(
        mut,
        seeds = [VAULT_SEED, bounty.key().as_ref()],
        bump = bounty.vault_bump
    )]
    pub vault: SystemAccount<'info>,

    pub system_program: Program<'info, System>,
}

pub fn handle_refund_expired(ctx: Context<RefundExpired>) -> Result<()> {
    let clock = Clock::get()?;
    let bounty = &mut ctx.accounts.bounty;

    require!(
        bounty.status == BountyStatus::Open,
        ClaimGuardError::BountyNotOpen
    );
    require!(
        clock.unix_timestamp > bounty.expires_at,
        ClaimGuardError::BountyNotExpired
    );

    let refund_amount = bounty.reward_lamports;
    let vault_lamports = ctx.accounts.vault.lamports();
    let _remaining = vault_lamports
        .checked_sub(refund_amount)
        .ok_or(ClaimGuardError::InsufficientVaultBalance)?;
    let _creator_after = ctx
        .accounts
        .creator
        .lamports()
        .checked_add(refund_amount)
        .ok_or(ClaimGuardError::ArithmeticOverflow)?;

    bounty.status = BountyStatus::Refunded;

    let bounty_key = bounty.key();
    transfer_from_vault(
        ctx.accounts.system_program.key(),
        ctx.accounts.vault.to_account_info(),
        ctx.accounts.creator.to_account_info(),
        bounty_key,
        bounty.vault_bump,
        refund_amount,
    )?;

    emit!(BountyRefunded {
        bounty: bounty_key,
        creator: ctx.accounts.creator.key(),
        reward_lamports: refund_amount,
        refunded_at: clock.unix_timestamp,
    });

    Ok(())
}

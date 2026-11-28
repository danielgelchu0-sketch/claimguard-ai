use anchor_lang::prelude::*;

use crate::{
    constants::{BOUNTY_SEED, VAULT_SEED},
    error::ClaimGuardError,
    instructions::transfer_from_vault,
    state::{BountyClaimed, BountyEscrow, BountyStatus},
};

#[derive(Accounts)]
pub struct VerifyAndClaim<'info> {
    /// Authorized ClaimGuard verifier signing off on the off-chain Firecrawl proof.
    #[account(
        constraint = verifier.key() == bounty.verifier @ ClaimGuardError::UnauthorizedVerifier
    )]
    pub verifier: Signer<'info>,

    /// Recipient receiving the escrowed SOL payout.
    #[account(mut)]
    pub claimant: SystemAccount<'info>,

    /// Bounty state account (validated by PDA seeds and open status).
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

pub fn handle_verify_and_claim(
    ctx: Context<VerifyAndClaim>,
    proof_hash: [u8; 32],
    verified_url_hash: [u8; 32],
) -> Result<()> {
    let clock = Clock::get()?;
    let bounty = &mut ctx.accounts.bounty;

    require!(
        bounty.status == BountyStatus::Open,
        ClaimGuardError::BountyNotOpen
    );
    require!(
        clock.unix_timestamp <= bounty.expires_at,
        ClaimGuardError::BountyExpired
    );
    require!(
        ctx.accounts.claimant.key() != Pubkey::default(),
        ClaimGuardError::InvalidClaimant
    );
    if let Some(expected_recipient) = bounty.recipient {
        require_keys_eq!(
            ctx.accounts.claimant.key(),
            expected_recipient,
            ClaimGuardError::UnauthorizedClaimant
        );
    }
    require!(proof_hash != [0u8; 32], ClaimGuardError::InvalidProofHash);
    require!(
        verified_url_hash == bounty.target_url_hash,
        ClaimGuardError::UrlHashMismatch
    );

    let payout = bounty.reward_lamports;
    let vault_lamports = ctx.accounts.vault.lamports();
    let _remaining = vault_lamports
        .checked_sub(payout)
        .ok_or(ClaimGuardError::InsufficientVaultBalance)?;
    let _claimant_after = ctx
        .accounts
        .claimant
        .lamports()
        .checked_add(payout)
        .ok_or(ClaimGuardError::ArithmeticOverflow)?;

    // Mark claimed before CPI to preserve clean state invariants.
    bounty.status = BountyStatus::Claimed;
    bounty.claimant = Some(ctx.accounts.claimant.key());
    bounty.proof_hash = proof_hash;
    bounty.claimed_at = Some(clock.unix_timestamp);

    let bounty_key = bounty.key();
    transfer_from_vault(
        ctx.accounts.system_program.key(),
        ctx.accounts.vault.to_account_info(),
        ctx.accounts.claimant.to_account_info(),
        bounty_key,
        bounty.vault_bump,
        payout,
    )?;

    emit!(BountyClaimed {
        bounty: bounty_key,
        claimant: ctx.accounts.claimant.key(),
        verifier: ctx.accounts.verifier.key(),
        reward_lamports: payout,
        proof_hash,
        claimed_at: clock.unix_timestamp,
    });

    Ok(())
}

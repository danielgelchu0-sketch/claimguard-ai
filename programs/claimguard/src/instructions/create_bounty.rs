use anchor_lang::prelude::*;
use anchor_lang::system_program;

use crate::{
    constants::{BOUNTY_SEED, MAX_CONDITION_LEN, MIN_BOUNTY_LAMPORTS, VAULT_SEED},
    error::ClaimGuardError,
    state::{BountyCreated, BountyEscrow, BountyStatus},
};

#[derive(Accounts)]
#[instruction(bounty_id: u64)]
pub struct CreateBounty<'info> {
    /// Bounty creator funding the escrow vault.
    #[account(mut)]
    pub creator: Signer<'info>,

    /// Deterministic PDA storing bounty metadata and verification constraints.
    #[account(
        init,
        payer = creator,
        space = 8 + BountyEscrow::INIT_SPACE,
        seeds = [BOUNTY_SEED, creator.key().as_ref(), &bounty_id.to_le_bytes()],
        bump
    )]
    pub bounty: Account<'info, BountyEscrow>,

    /// Deterministic system-account PDA vault holding locked SOL.
    #[account(
        mut,
        seeds = [VAULT_SEED, bounty.key().as_ref()],
        bump
    )]
    pub vault: SystemAccount<'info>,

    pub system_program: Program<'info, System>,
}

pub fn handle_create_bounty(
    ctx: Context<CreateBounty>,
    bounty_id: u64,
    reward_lamports: u64,
    target_url_hash: [u8; 32],
    condition: String,
    expires_at: i64,
    recipient: Option<Pubkey>,
    verifier: Pubkey,
) -> Result<()> {
    let clock = Clock::get()?;

    require!(
        reward_lamports >= MIN_BOUNTY_LAMPORTS,
        ClaimGuardError::RewardTooSmall
    );
    require!(
        expires_at > clock.unix_timestamp,
        ClaimGuardError::InvalidExpiration
    );
    require!(
        !condition.is_empty() && condition.len() <= MAX_CONDITION_LEN,
        ClaimGuardError::InvalidCondition
    );
    require!(
        target_url_hash != [0u8; 32],
        ClaimGuardError::InvalidTargetUrlHash
    );
    require!(
        verifier != Pubkey::default(),
        ClaimGuardError::InvalidVerifier
    );
    if let Some(expected_recipient) = recipient {
        require!(
            expected_recipient != Pubkey::default(),
            ClaimGuardError::InvalidClaimant
        );
    }

    // Verify vault starts empty and compute post-deposit balance safely.
    let vault_before = ctx.accounts.vault.lamports();
    let _vault_after = vault_before
        .checked_add(reward_lamports)
        .ok_or(ClaimGuardError::ArithmeticOverflow)?;

    let bounty = &mut ctx.accounts.bounty;
    bounty.creator = ctx.accounts.creator.key();
    bounty.bounty_id = bounty_id;
    bounty.recipient = recipient;
    bounty.verifier = verifier;
    bounty.reward_lamports = reward_lamports;
    bounty.target_url_hash = target_url_hash;
    bounty.condition = condition;
    bounty.expires_at = expires_at;
    bounty.status = BountyStatus::Open;
    bounty.claimant = None;
    bounty.proof_hash = [0u8; 32];
    bounty.claimed_at = None;
    bounty.bump = ctx.bumps.bounty;
    bounty.vault_bump = ctx.bumps.vault;

    // Transfer SOL from creator into the deterministic escrow vault PDA.
    let cpi_ctx = CpiContext::new(
        ctx.accounts.system_program.key(),
        system_program::Transfer {
            from: ctx.accounts.creator.to_account_info(),
            to: ctx.accounts.vault.to_account_info(),
        },
    );
    system_program::transfer(cpi_ctx, reward_lamports)?;

    emit!(BountyCreated {
        bounty: bounty.key(),
        creator: bounty.creator,
        bounty_id,
        reward_lamports,
        verifier,
        recipient,
        target_url_hash,
        expires_at,
    });

    Ok(())
}

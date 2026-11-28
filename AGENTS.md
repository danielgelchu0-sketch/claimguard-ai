# Solana Hackathon Project Context

## Environment & Toolchain
- OS: Fedora Linux 44
- Rust: 1.100.0
- Solana CLI: 4.4.1 (Agave) configured for `devnet`
- Anchor CLI: 1.2.2

## Development Rules
1. Target Anchor 1.2.2 syntax and patterns (`declare_id!`, `#[program]`, `#[derive(Accounts)]`, PDA seeds/bumps).
2. Always include comprehensive TypeScript/Rust integration tests in `tests/` and verify with `anchor test` before declaring a feature complete.
3. Keep program logic modular and secure (validate account ownership, signers, and arithmetic overflow using `checked_add`/`checked_sub`).
4. When building a frontend, connect via `@solana/web3.js` and `@coral-xyz/anchor` targeting Solana Devnet.

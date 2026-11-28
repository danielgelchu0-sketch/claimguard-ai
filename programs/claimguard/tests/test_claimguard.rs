use {
    anchor_lang::{
        prelude::Pubkey,
        solana_program::{instruction::Instruction, system_program},
        AccountDeserialize, InstructionData, ToAccountMetas,
    },
    claimguard::{
        constants::{BOUNTY_SEED, VAULT_SEED},
        state::{BountyEscrow, BountyStatus},
    },
    litesvm::LiteSVM,
    solana_keypair::Keypair,
    solana_message::{Message, VersionedMessage},
    solana_signer::Signer,
    solana_transaction::versioned::VersionedTransaction,
};

fn derive_bounty_pdas(program_id: &Pubkey, creator: &Pubkey, bounty_id: u64) -> (Pubkey, Pubkey) {
    let (bounty, _) = Pubkey::find_program_address(
        &[BOUNTY_SEED, creator.as_ref(), &bounty_id.to_le_bytes()],
        program_id,
    );
    let (vault, _) = Pubkey::find_program_address(&[VAULT_SEED, bounty.as_ref()], program_id);
    (bounty, vault)
}

fn send_ix(
    svm: &mut LiteSVM,
    ix: Instruction,
    payer: &Keypair,
    signers: &[&Keypair],
) -> Result<(), String> {
    let blockhash = svm.latest_blockhash();
    let msg = Message::new_with_blockhash(&[ix], Some(&payer.pubkey()), &blockhash);
    let tx = VersionedTransaction::try_new(VersionedMessage::Legacy(msg), signers)
        .map_err(|e| e.to_string())?;
    svm.send_transaction(tx)
        .map(|_| ())
        .map_err(|e| format!("{:?}", e))
}

fn setup_svm() -> (LiteSVM, Pubkey, Keypair, Keypair, Keypair) {
    let program_id = claimguard::id();
    let mut svm = LiteSVM::new();
    let bytes = include_bytes!(concat!(
        env!("CARGO_TARGET_TMPDIR"),
        "/../deploy/claimguard.so"
    ));
    svm.add_program(program_id, bytes).unwrap();

    let creator = Keypair::new();
    let verifier = Keypair::new();
    let hunter = Keypair::new();

    svm.airdrop(&creator.pubkey(), 5_000_000_000).unwrap();
    svm.airdrop(&verifier.pubkey(), 1_000_000_000).unwrap();
    svm.airdrop(&hunter.pubkey(), 1_000_000_000).unwrap();

    (svm, program_id, creator, verifier, hunter)
}

#[test]
fn test_create_and_verify_claim_happy_path() {
    let (mut svm, program_id, creator, verifier, hunter) = setup_svm();
    let bounty_id = 1u64;
    let reward = 500_000_000u64;
    let url_hash = [7u8; 32];
    let proof_hash = [9u8; 32];
    let (bounty, vault) = derive_bounty_pdas(&program_id, &creator.pubkey(), bounty_id);

    let create_ix = Instruction::new_with_bytes(
        program_id,
        &claimguard::instruction::CreateBounty {
            bounty_id,
            reward_lamports: reward,
            target_url_hash: url_hash,
            condition: "PR merged with passing CI".to_string(),
            expires_at: 4_000_000_000,
            recipient: Some(hunter.pubkey()),
            verifier: verifier.pubkey(),
        }
        .data(),
        claimguard::accounts::CreateBounty {
            creator: creator.pubkey(),
            bounty,
            vault,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );

    send_ix(&mut svm, create_ix, &creator, &[&creator]).expect("create_bounty should succeed");
    assert_eq!(svm.get_balance(&vault).unwrap(), reward);

    let hunter_before = svm.get_balance(&hunter.pubkey()).unwrap();
    let claim_ix = Instruction::new_with_bytes(
        program_id,
        &claimguard::instruction::VerifyAndClaim {
            proof_hash,
            verified_url_hash: url_hash,
        }
        .data(),
        claimguard::accounts::VerifyAndClaim {
            verifier: verifier.pubkey(),
            claimant: hunter.pubkey(),
            bounty,
            vault,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );

    send_ix(&mut svm, claim_ix, &verifier, &[&verifier]).expect("verify_and_claim should succeed");

    let hunter_after = svm.get_balance(&hunter.pubkey()).unwrap();
    assert_eq!(hunter_after - hunter_before, reward);
    assert_eq!(svm.get_balance(&vault).unwrap_or(0), 0);

    let account = svm.get_account(&bounty).unwrap();
    let mut data: &[u8] = &account.data;
    let state = BountyEscrow::try_deserialize(&mut data).unwrap();
    assert_eq!(state.status, BountyStatus::Claimed);
    assert_eq!(state.claimant, Some(hunter.pubkey()));
    assert_eq!(state.proof_hash, proof_hash);
}

#[test]
fn test_rejects_invalid_proof_and_unauthorized_actors() {
    let (mut svm, program_id, creator, verifier, hunter) = setup_svm();
    let attacker = Keypair::new();
    svm.airdrop(&attacker.pubkey(), 1_000_000_000).unwrap();

    let bounty_id = 2u64;
    let reward = 200_000_000u64;
    let url_hash = [11u8; 32];
    let (bounty, vault) = derive_bounty_pdas(&program_id, &creator.pubkey(), bounty_id);

    let create_ix = Instruction::new_with_bytes(
        program_id,
        &claimguard::instruction::CreateBounty {
            bounty_id,
            reward_lamports: reward,
            target_url_hash: url_hash,
            condition: "Docs page contains Solana Devnet guide".to_string(),
            expires_at: 4_000_000_000,
            recipient: Some(hunter.pubkey()),
            verifier: verifier.pubkey(),
        }
        .data(),
        claimguard::accounts::CreateBounty {
            creator: creator.pubkey(),
            bounty,
            vault,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );
    send_ix(&mut svm, create_ix, &creator, &[&creator]).unwrap();

    // 1. Reject all-zero proof hash
    let zero_proof_ix = Instruction::new_with_bytes(
        program_id,
        &claimguard::instruction::VerifyAndClaim {
            proof_hash: [0u8; 32],
            verified_url_hash: url_hash,
        }
        .data(),
        claimguard::accounts::VerifyAndClaim {
            verifier: verifier.pubkey(),
            claimant: hunter.pubkey(),
            bounty,
            vault,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );
    assert!(send_ix(&mut svm, zero_proof_ix, &verifier, &[&verifier]).is_err());

    // 2. Reject mismatched target URL hash
    let wrong_url_ix = Instruction::new_with_bytes(
        program_id,
        &claimguard::instruction::VerifyAndClaim {
            proof_hash: [42u8; 32],
            verified_url_hash: [99u8; 32],
        }
        .data(),
        claimguard::accounts::VerifyAndClaim {
            verifier: verifier.pubkey(),
            claimant: hunter.pubkey(),
            bounty,
            vault,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );
    assert!(send_ix(&mut svm, wrong_url_ix, &verifier, &[&verifier]).is_err());

    // 3. Reject unauthorized verifier
    let bad_verifier_ix = Instruction::new_with_bytes(
        program_id,
        &claimguard::instruction::VerifyAndClaim {
            proof_hash: [42u8; 32],
            verified_url_hash: url_hash,
        }
        .data(),
        claimguard::accounts::VerifyAndClaim {
            verifier: attacker.pubkey(),
            claimant: hunter.pubkey(),
            bounty,
            vault,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );
    assert!(send_ix(&mut svm, bad_verifier_ix, &attacker, &[&attacker]).is_err());

    // 4. Reject unauthorized claimant on targeted bounty
    let bad_claimant_ix = Instruction::new_with_bytes(
        program_id,
        &claimguard::instruction::VerifyAndClaim {
            proof_hash: [42u8; 32],
            verified_url_hash: url_hash,
        }
        .data(),
        claimguard::accounts::VerifyAndClaim {
            verifier: verifier.pubkey(),
            claimant: attacker.pubkey(),
            bounty,
            vault,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );
    assert!(send_ix(&mut svm, bad_claimant_ix, &verifier, &[&verifier]).is_err());

    // 5. Reject premature refund
    let early_refund_ix = Instruction::new_with_bytes(
        program_id,
        &claimguard::instruction::RefundExpired {}.data(),
        claimguard::accounts::RefundExpired {
            creator: creator.pubkey(),
            bounty,
            vault,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );
    assert!(send_ix(&mut svm, early_refund_ix, &creator, &[&creator]).is_err());
}

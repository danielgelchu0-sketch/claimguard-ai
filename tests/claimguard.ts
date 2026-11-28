import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import {
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SYSVAR_CLOCK_PUBKEY,
  SystemProgram,
} from "@solana/web3.js";
import { createHash } from "crypto";
import { expect } from "chai";
import type { Claimguard } from "../target/types/claimguard";

const BOUNTY_SEED = Buffer.from("bounty");
const VAULT_SEED = Buffer.from("vault");

function sha256Bytes(input: string): number[] {
  return Array.from(createHash("sha256").update(input).digest());
}

function deriveBountyPdas(
  programId: PublicKey,
  creator: PublicKey,
  bountyId: anchor.BN
): { bountyPda: PublicKey; vaultPda: PublicKey } {
  const [bountyPda] = PublicKey.findProgramAddressSync(
    [BOUNTY_SEED, creator.toBuffer(), bountyId.toArrayLike(Buffer, "le", 8)],
    programId
  );
  const [vaultPda] = PublicKey.findProgramAddressSync(
    [VAULT_SEED, bountyPda.toBuffer()],
    programId
  );
  return { bountyPda, vaultPda };
}

async function getValidatorTimestamp(
  connection: anchor.web3.Connection
): Promise<number> {
  const clockInfo = await connection.getAccountInfo(SYSVAR_CLOCK_PUBKEY);
  if (!clockInfo) {
    throw new Error("Unable to fetch Solana Clock sysvar");
  }
  return Number(clockInfo.data.readBigInt64LE(32));
}

async function waitUntilTimestamp(
  connection: anchor.web3.Connection,
  targetTimestamp: number
): Promise<void> {
  for (let i = 0; i < 40; i++) {
    const now = await getValidatorTimestamp(connection);
    if (now > targetTimestamp) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Timed out waiting for validator clock > ${targetTimestamp}`);
}

async function airdrop(
  connection: anchor.web3.Connection,
  pubkey: PublicKey,
  sol: number
): Promise<void> {
  const sig = await connection.requestAirdrop(pubkey, sol * LAMPORTS_PER_SOL);
  const latest = await connection.getLatestBlockhash();
  await connection.confirmTransaction({ signature: sig, ...latest }, "confirmed");
}

describe("claimguard integration tests", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.Claimguard as Program<Claimguard>;
  const connection = provider.connection;

  const creator = (provider.wallet as anchor.Wallet).payer;
  const verifier = Keypair.generate();
  const hunter = Keypair.generate();
  const attacker = Keypair.generate();

  before(async () => {
    await Promise.all([
      airdrop(connection, verifier.publicKey, 2),
      airdrop(connection, hunter.publicKey, 1),
      airdrop(connection, attacker.publicKey, 1),
    ]);
  });

  it("creates an open bounty and atomically releases SOL on valid verification", async () => {
    const bountyId = new anchor.BN(101);
    const rewardLamports = new anchor.BN(0.25 * LAMPORTS_PER_SOL);
    const targetUrl = "https://github.com/solana-labs/solana/pull/1";
    const targetUrlHash = sha256Bytes(targetUrl);
    const proofHash = sha256Bytes("# PR #1 Merged\nVerified live proof snapshot");
    const now = await getValidatorTimestamp(connection);
    const expiresAt = new anchor.BN(now + 120);

    const { bountyPda, vaultPda } = deriveBountyPdas(
      program.programId,
      creator.publicKey,
      bountyId
    );

    await program.methods
      .createBounty(
        bountyId,
        rewardLamports,
        targetUrlHash,
        "PR #1 is merged and contains deployment proof",
        expiresAt,
        null,
        verifier.publicKey
      )
      .accounts({
        creator: creator.publicKey,
        bounty: bountyPda,
        vault: vaultPda,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    const vaultBalanceAfterCreate = await connection.getBalance(vaultPda);
    expect(vaultBalanceAfterCreate).to.equal(rewardLamports.toNumber());

    const hunterBalanceBefore = await connection.getBalance(hunter.publicKey);

    await program.methods
      .verifyAndClaim(proofHash, targetUrlHash)
      .accounts({
        verifier: verifier.publicKey,
        claimant: hunter.publicKey,
        bounty: bountyPda,
        vault: vaultPda,
        systemProgram: SystemProgram.programId,
      })
      .signers([verifier])
      .rpc();

    const hunterBalanceAfter = await connection.getBalance(hunter.publicKey);
    const vaultBalanceAfterClaim = await connection.getBalance(vaultPda);

    expect(hunterBalanceAfter - hunterBalanceBefore).to.equal(
      rewardLamports.toNumber()
    );
    expect(vaultBalanceAfterClaim).to.equal(0);

    const bountyAccount = await program.account.bountyEscrow.fetch(bountyPda);
    expect(bountyAccount.status).to.deep.equal({ claimed: {} });
    expect(bountyAccount.claimant?.toBase58()).to.equal(
      hunter.publicKey.toBase58()
    );
    expect(Array.from(bountyAccount.proofHash)).to.deep.equal(proofHash);
  });

  it("rejects invalid proof hashes and mismatched target URL hashes", async () => {
    const bountyId = new anchor.BN(102);
    const rewardLamports = new anchor.BN(0.1 * LAMPORTS_PER_SOL);
    const targetUrlHash = sha256Bytes("https://docs.solana.com/cli");
    const wrongUrlHash = sha256Bytes("https://evil.example.com/fake");
    const now = await getValidatorTimestamp(connection);
    const expiresAt = new anchor.BN(now + 120);

    const { bountyPda, vaultPda } = deriveBountyPdas(
      program.programId,
      creator.publicKey,
      bountyId
    );

    await program.methods
      .createBounty(
        bountyId,
        rewardLamports,
        targetUrlHash,
        "Contains CLI install instructions",
        expiresAt,
        hunter.publicKey,
        verifier.publicKey
      )
      .accounts({
        creator: creator.publicKey,
        bounty: bountyPda,
        vault: vaultPda,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    // All-zero proof hash must fail
    let failedZeroProof = false;
    try {
      await program.methods
        .verifyAndClaim(new Array(32).fill(0), targetUrlHash)
        .accounts({
          verifier: verifier.publicKey,
          claimant: hunter.publicKey,
          bounty: bountyPda,
          vault: vaultPda,
          systemProgram: SystemProgram.programId,
        })
        .signers([verifier])
        .rpc();
    } catch (err: unknown) {
      failedZeroProof = true;
      expect(String(err)).to.include("InvalidProofHash");
    }
    expect(failedZeroProof).to.equal(true);

    // Mismatched verified URL hash must fail
    let failedUrlMismatch = false;
    try {
      await program.methods
        .verifyAndClaim(sha256Bytes("valid-proof"), wrongUrlHash)
        .accounts({
          verifier: verifier.publicKey,
          claimant: hunter.publicKey,
          bounty: bountyPda,
          vault: vaultPda,
          systemProgram: SystemProgram.programId,
        })
        .signers([verifier])
        .rpc();
    } catch (err: unknown) {
      failedUrlMismatch = true;
      expect(String(err)).to.include("UrlHashMismatch");
    }
    expect(failedUrlMismatch).to.equal(true);
  });

  it("rejects unauthorized verifiers, unauthorized claimants, and unauthorized refunds", async () => {
    const bountyId = new anchor.BN(103);
    const rewardLamports = new anchor.BN(0.1 * LAMPORTS_PER_SOL);
    const targetUrlHash = sha256Bytes("https://example.org/bounty-103");
    const proofHash = sha256Bytes("proof-103");
    const now = await getValidatorTimestamp(connection);
    const expiresAt = new anchor.BN(now + 120);

    const { bountyPda, vaultPda } = deriveBountyPdas(
      program.programId,
      creator.publicKey,
      bountyId
    );

    await program.methods
      .createBounty(
        bountyId,
        rewardLamports,
        targetUrlHash,
        "Designated recipient check",
        expiresAt,
        hunter.publicKey,
        verifier.publicKey
      )
      .accounts({
        creator: creator.publicKey,
        bounty: bountyPda,
        vault: vaultPda,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    // 1. Unauthorized verifier
    let failedVerifier = false;
    try {
      await program.methods
        .verifyAndClaim(proofHash, targetUrlHash)
        .accounts({
          verifier: attacker.publicKey,
          claimant: hunter.publicKey,
          bounty: bountyPda,
          vault: vaultPda,
          systemProgram: SystemProgram.programId,
        })
        .signers([attacker])
        .rpc();
    } catch (err: unknown) {
      failedVerifier = true;
      expect(String(err)).to.include("UnauthorizedVerifier");
    }
    expect(failedVerifier).to.equal(true);

    // 2. Unauthorized claimant on targeted bounty
    let failedClaimant = false;
    try {
      await program.methods
        .verifyAndClaim(proofHash, targetUrlHash)
        .accounts({
          verifier: verifier.publicKey,
          claimant: attacker.publicKey,
          bounty: bountyPda,
          vault: vaultPda,
          systemProgram: SystemProgram.programId,
        })
        .signers([verifier])
        .rpc();
    } catch (err: unknown) {
      failedClaimant = true;
      expect(String(err)).to.include("UnauthorizedClaimant");
    }
    expect(failedClaimant).to.equal(true);

    // 3. Unauthorized creator trying to refund
    let failedCreatorRefund = false;
    try {
      await program.methods
        .refundExpired()
        .accounts({
          creator: attacker.publicKey,
          bounty: bountyPda,
          vault: vaultPda,
          systemProgram: SystemProgram.programId,
        })
        .signers([attacker])
        .rpc();
    } catch (err: unknown) {
      failedCreatorRefund = true;
      expect(String(err)).to.include("UnauthorizedCreator");
    }
    expect(failedCreatorRefund).to.equal(true);
  });

  it("blocks premature refunds, allows expired refunds, and blocks claims after expiration", async () => {
    const bountyId = new anchor.BN(104);
    const rewardLamports = new anchor.BN(0.15 * LAMPORTS_PER_SOL);
    const targetUrlHash = sha256Bytes("https://example.org/bounty-104");
    const proofHash = sha256Bytes("proof-104");
    const now = await getValidatorTimestamp(connection);
    const expiresAtNum = now + 4;
    const expiresAt = new anchor.BN(expiresAtNum);

    const { bountyPda, vaultPda } = deriveBountyPdas(
      program.programId,
      creator.publicKey,
      bountyId
    );

    await program.methods
      .createBounty(
        bountyId,
        rewardLamports,
        targetUrlHash,
        "Short-lived bounty for expiration test",
        expiresAt,
        null,
        verifier.publicKey
      )
      .accounts({
        creator: creator.publicKey,
        bounty: bountyPda,
        vault: vaultPda,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    // Premature refund must fail
    let failedEarlyRefund = false;
    try {
      await program.methods
        .refundExpired()
        .accounts({
          creator: creator.publicKey,
          bounty: bountyPda,
          vault: vaultPda,
          systemProgram: SystemProgram.programId,
        })
        .rpc();
    } catch (err: unknown) {
      failedEarlyRefund = true;
      expect(String(err)).to.include("BountyNotExpired");
    }
    expect(failedEarlyRefund).to.equal(true);

    // Wait for validator clock to pass expiresAt
    await waitUntilTimestamp(connection, expiresAtNum);

    // Claiming after expiration must fail
    let failedExpiredClaim = false;
    try {
      await program.methods
        .verifyAndClaim(proofHash, targetUrlHash)
        .accounts({
          verifier: verifier.publicKey,
          claimant: hunter.publicKey,
          bounty: bountyPda,
          vault: vaultPda,
          systemProgram: SystemProgram.programId,
        })
        .signers([verifier])
        .rpc();
    } catch (err: unknown) {
      failedExpiredClaim = true;
      expect(String(err)).to.include("BountyExpired");
    }
    expect(failedExpiredClaim).to.equal(true);

    // Creator reclaims expired SOL
    const creatorBefore = await connection.getBalance(creator.publicKey);
    await program.methods
      .refundExpired()
      .accounts({
        creator: creator.publicKey,
        bounty: bountyPda,
        vault: vaultPda,
        systemProgram: SystemProgram.programId,
      })
      .rpc();
    const creatorAfter = await connection.getBalance(creator.publicKey);
    const vaultAfter = await connection.getBalance(vaultPda);

    expect(vaultAfter).to.equal(0);
    // Creator pays a small tx fee (~5000 lamports), so net gain is reward - fee
    expect(creatorAfter - creatorBefore).to.be.greaterThan(
      rewardLamports.toNumber() - 50_000
    );

    const bountyAccount = await program.account.bountyEscrow.fetch(bountyPda);
    expect(bountyAccount.status).to.deep.equal({ refunded: {} });

    // Double refund must fail
    let failedDoubleRefund = false;
    try {
      await program.methods
        .refundExpired()
        .accounts({
          creator: creator.publicKey,
          bounty: bountyPda,
          vault: vaultPda,
          systemProgram: SystemProgram.programId,
        })
        .rpc();
    } catch (err: unknown) {
      failedDoubleRefund = true;
      expect(String(err)).to.include("BountyNotOpen");
    }
    expect(failedDoubleRefund).to.equal(true);
  });
});

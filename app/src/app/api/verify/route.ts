import {
  Connection,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import { NextRequest, NextResponse } from "next/server";
import { patchBounty } from "@/lib/bounty-store";
import {
  deriveBountyPdas,
  explorerTxUrl,
  getClaimGuardProgram,
  getVerifierKeypairFromEnv,
  RPC_URL,
  shortenAddress,
} from "@/lib/solana";
import {
  evaluateProofCondition,
  scrapeTargetUrl,
  sha256Buffer,
} from "@/lib/verifier";
import type { VerifyResult } from "@/types/bounty";

export const dynamic = "force-dynamic";

interface VerifyRequestBody {
  bountyPda: string;
  creator: string;
  bountyId: string;
  claimant: string;
  targetUrl: string;
  condition: string;
  rewardSol?: number;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as VerifyRequestBody;
    const {
      bountyPda,
      creator,
      bountyId,
      claimant,
      targetUrl,
      condition,
      rewardSol,
    } = body;

    if (!bountyPda || !creator || !bountyId || !claimant || !targetUrl || !condition) {
      return NextResponse.json(
        { error: "Missing required verification fields" },
        { status: 400 }
      );
    }

    const verifierKp = getVerifierKeypairFromEnv();
    if (!verifierKp) {
      return NextResponse.json(
        { error: "VERIFIER_SECRET_KEY is not configured on the server" },
        { status: 500 }
      );
    }

    const creatorPubkey = new PublicKey(creator);
    const claimantPubkey = new PublicKey(claimant);
    const { bountyPda: derivedBountyPda, vaultPda } = deriveBountyPdas(
      creatorPubkey,
      bountyId
    );
    if (derivedBountyPda.toBase58() !== bountyPda) {
      return NextResponse.json(
        { error: "Provided bountyPda does not match creator + bountyId seeds" },
        { status: 400 }
      );
    }

    const connection = new Connection(RPC_URL, "confirmed");
    const program = getClaimGuardProgram(connection);

    // Fetch live on-chain account state before scraping
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const onChainBounty = await (program.account as any).bountyEscrow.fetch(
      derivedBountyPda
    );

    if (!("open" in onChainBounty.status)) {
      return NextResponse.json(
        { error: "This bounty has already been claimed or refunded on-chain" },
        { status: 409 }
      );
    }

    const onChainVerifier = (onChainBounty.verifier as PublicKey).toBase58();
    if (onChainVerifier !== verifierKp.publicKey.toBase58()) {
      return NextResponse.json(
        {
          error: `On-chain verifier (${onChainVerifier}) does not match configured server verifier (${verifierKp.publicKey.toBase58()})`,
        },
        { status: 403 }
      );
    }

    const verifiedUrlHashBuf = sha256Buffer(targetUrl);
    const onChainUrlHashHex = Buffer.from(
      onChainBounty.targetUrlHash as number[]
    ).toString("hex");
    if (verifiedUrlHashBuf.toString("hex") !== onChainUrlHashHex) {
      return NextResponse.json(
        {
          error:
            "Target URL SHA-256 hash does not match the immutable hash locked on-chain",
        },
        { status: 400 }
      );
    }

    // 1. Scrape target URL via Firecrawl (or live fetch fallback)
    const scraped = await scrapeTargetUrl(targetUrl);

    // 2. Evaluate proof condition deterministically
    const evaluation = evaluateProofCondition(scraped.markdown, condition);
    const rewardAmountSol =
      rewardSol ?? Number(onChainBounty.rewardLamports) / LAMPORTS_PER_SOL;

    if (!evaluation.passed) {
      const failScript = `ClaimGuard verification failed for ${targetUrl}. ${evaluation.reason} Escrow of ${rewardAmountSol} SOL remains locked.`;
      const failResponse: VerifyResult = {
        verified: false,
        reason: evaluation.reason,
        scrapeMode: scraped.scrapeMode,
        matchedTerms: evaluation.matchedTerms,
        missingTerms: evaluation.missingTerms,
        proofHashHex: null,
        proofSnippet: evaluation.excerpt,
        executedOnChain: false,
        voiceScript: failScript,
      };
      return NextResponse.json(failResponse);
    }

    // 3. Compute canonical SHA-256 proof hash of scraped Markdown
    const proofHashBuf = sha256Buffer(scraped.markdown);
    const proofHashHex = proofHashBuf.toString("hex");

    // 4. Build Anchor verify_and_claim instruction
    const ix = await program.methods
      .verifyAndClaim(
        Array.from(proofHashBuf),
        Array.from(verifiedUrlHashBuf)
      )
      .accountsPartial({
        verifier: verifierKp.publicKey,
        claimant: claimantPubkey,
        bounty: derivedBountyPda,
        vault: vaultPda,
        systemProgram: SystemProgram.programId,
      })
      .instruction();

    const { blockhash, lastValidBlockHeight } =
      await connection.getLatestBlockhash("confirmed");

    const verifierBalance = await connection.getBalance(verifierKp.publicKey);
    const shortProof = `${proofHashHex.slice(0, 8)}...${proofHashHex.slice(-6)}`;
    const shortClaimant = shortenAddress(claimantPubkey.toBase58());

    // If server verifier holds Devnet SOL for gas, execute atomically on-chain right now.
    if (verifierBalance >= 5_000_000) {
      const tx = new Transaction({
        feePayer: verifierKp.publicKey,
        blockhash,
        lastValidBlockHeight,
      }).add(ix);
      tx.sign(verifierKp);

      const txSignature = await connection.sendRawTransaction(tx.serialize(), {
        skipPreflight: false,
      });
      await connection.confirmTransaction(
        { signature: txSignature, blockhash, lastValidBlockHeight },
        "confirmed"
      );

      const updatedBounty = await patchBounty(derivedBountyPda.toBase58(), {
        status: "Claimed",
        claimant: claimantPubkey.toBase58(),
        proof_hash: proofHashHex,
        proof_snippet: evaluation.excerpt,
        proof_source: scraped.scrapeMode,
        claim_tx_sig: txSignature,
      });

      const successScript = `ClaimGuard verified ${targetUrl} via ${
        scraped.scrapeMode === "firecrawl" ? "Firecrawl" : "live web scrape"
      } with SHA-256 proof ${shortProof}. Releasing ${rewardAmountSol} SOL on Solana Devnet to ${shortClaimant}.`;

      const result: VerifyResult = {
        verified: true,
        reason: evaluation.reason,
        scrapeMode: scraped.scrapeMode,
        matchedTerms: evaluation.matchedTerms,
        missingTerms: evaluation.missingTerms,
        proofHashHex,
        proofSnippet: evaluation.excerpt,
        executedOnChain: true,
        txSignature,
        explorerUrl: explorerTxUrl(txSignature),
        voiceScript: successScript,
        bounty: updatedBounty ?? undefined,
      };
      return NextResponse.json(result);
    }

    // Fallback when verifier wallet is unfunded: partially sign and let claimant pay fee in Phantom
    const tx = new Transaction({
      feePayer: claimantPubkey,
      blockhash,
      lastValidBlockHeight,
    }).add(ix);
    tx.partialSign(verifierKp);

    const serializedTransaction = tx
      .serialize({ requireAllSignatures: false })
      .toString("base64");

    const pendingScript = `ClaimGuard verified ${targetUrl} with proof hash ${shortProof}. Approve the transaction in your wallet to claim ${rewardAmountSol} SOL on Solana Devnet.`;

    const result: VerifyResult = {
      verified: true,
      reason: evaluation.reason,
      scrapeMode: scraped.scrapeMode,
      matchedTerms: evaluation.matchedTerms,
      missingTerms: evaluation.missingTerms,
      proofHashHex,
      proofSnippet: evaluation.excerpt,
      executedOnChain: false,
      serializedTransaction,
      voiceScript: pendingScript,
    };
    return NextResponse.json(result);
  } catch (error) {
    console.error("Verify error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Verification engine error",
      },
      { status: 500 }
    );
  }
}

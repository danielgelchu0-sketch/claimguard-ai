"use client";

import React, { useState } from "react";
import { AnchorProvider } from "@coral-xyz/anchor";
import { useAnchorWallet, useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Flame,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Volume2,
} from "lucide-react";
import {
  explorerAddressUrl,
  explorerTxUrl,
  getClaimGuardProgram,
  shortenAddress,
} from "@/lib/solana";
import type { BountyRecord, BountyStatus, VerifyResult } from "@/types/bounty";

interface BountyFeedProps {
  bounties: BountyRecord[];
  storageMode: "supabase" | "local-json";
  onRefresh: () => void;
  onUpdated: (bounty: BountyRecord) => void;
  onPlayVoice: (text: string) => void;
}

const STATUS_BADGE: Record<
  BountyStatus,
  { bg: string; label: string }
> = {
  Open: {
    bg: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    label: "Open Escrow",
  },
  Claimed: {
    bg: "border-purple-500/40 bg-purple-500/15 text-purple-200",
    label: "Verified & Paid",
  },
  Refunded: {
    bg: "border-amber-500/40 bg-amber-500/15 text-amber-200",
    label: "Expired & Refunded",
  },
};

export function BountyFeed({
  bounties,
  storageMode,
  onRefresh,
  onUpdated,
  onPlayVoice,
}: BountyFeedProps) {
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const anchorWallet = useAnchorWallet();

  const [filter, setFilter] = useState<"All" | BountyStatus>("All");
  const [busyPda, setBusyPda] = useState<string | null>(null);
  const [feedbackByPda, setFeedbackByPda] = useState<
    Record<string, { ok: boolean; message: string; snippet?: string; scrapeMode?: string }>
  >({});

  const filtered =
    filter === "All" ? bounties : bounties.filter((b) => b.status === filter);

  async function handleVerifyAndClaim(bounty: BountyRecord) {
    if (!publicKey) {
      setFeedbackByPda((prev) => ({
        ...prev,
        [bounty.bounty_pda]: {
          ok: false,
          message: "Connect your Phantom or Solflare wallet to receive the payout.",
        },
      }));
      return;
    }

    setBusyPda(bounty.bounty_pda);
    setFeedbackByPda((prev) => {
      const next = { ...prev };
      delete next[bounty.bounty_pda];
      return next;
    });

    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bountyPda: bounty.bounty_pda,
          creator: bounty.creator,
          bountyId: bounty.bounty_id,
          claimant: publicKey.toBase58(),
          targetUrl: bounty.target_url,
          condition: bounty.condition,
          rewardSol: bounty.reward_sol,
        }),
      });

      const data = (await res.json()) as VerifyResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Verification request failed");
      }

      // Speak verification result immediately via ElevenLabs / fallback
      if (data.voiceScript) {
        onPlayVoice(data.voiceScript);
      }

      if (!data.verified) {
        setFeedbackByPda((prev) => ({
          ...prev,
          [bounty.bounty_pda]: {
            ok: false,
            message: data.reason,
            snippet: data.proofSnippet,
            scrapeMode: data.scrapeMode,
          },
        }));
        return;
      }

      if (data.executedOnChain && data.txSignature) {
        if (data.bounty) {
          onUpdated(data.bounty);
        } else {
          onRefresh();
        }
        setFeedbackByPda((prev) => ({
          ...prev,
          [bounty.bounty_pda]: {
            ok: true,
            message: `Verified via ${data.scrapeMode}! Released ${bounty.reward_sol} SOL on Devnet.`,
            snippet: data.proofSnippet,
            scrapeMode: data.scrapeMode,
          },
        }));
        return;
      }

      // Fallback when server verifier isn't funded: send partially-signed tx via Phantom
      if (data.serializedTransaction) {
        const tx = Transaction.from(
          Buffer.from(data.serializedTransaction, "base64")
        );
        const txSignature = await sendTransaction(tx, connection);
        await connection.confirmTransaction(txSignature, "confirmed");

        const patchRes = await fetch("/api/bounties", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bounty_pda: bounty.bounty_pda,
            updates: {
              status: "Claimed",
              claimant: publicKey.toBase58(),
              proof_hash: data.proofHashHex,
              proof_snippet: data.proofSnippet,
              proof_source: data.scrapeMode,
              claim_tx_sig: txSignature,
            },
          }),
        });
        const patchJson = (await patchRes.json()) as { bounty?: BountyRecord };
        if (patchJson.bounty) {
          onUpdated(patchJson.bounty);
        } else {
          onRefresh();
        }
        setFeedbackByPda((prev) => ({
          ...prev,
          [bounty.bounty_pda]: {
            ok: true,
            message: `Proof verified & settled on Devnet!`,
            snippet: data.proofSnippet,
            scrapeMode: data.scrapeMode,
          },
        }));
      }
    } catch (err) {
      setFeedbackByPda((prev) => ({
        ...prev,
        [bounty.bounty_pda]: {
          ok: false,
          message: err instanceof Error ? err.message : "Claim failed",
        },
      }));
    } finally {
      setBusyPda(null);
    }
  }

  async function handleRefundExpired(bounty: BountyRecord) {
    if (!publicKey || !anchorWallet) return;
    setBusyPda(bounty.bounty_pda);

    try {
      const program = getClaimGuardProgram(
        connection,
        anchorWallet as AnchorProvider["wallet"]
      );
      const txSig = await program.methods
        .refundExpired()
        .accountsPartial({
          creator: publicKey,
          bounty: new PublicKey(bounty.bounty_pda),
          vault: new PublicKey(bounty.vault_pda),
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      const patchRes = await fetch("/api/bounties", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bounty_pda: bounty.bounty_pda,
          updates: {
            status: "Refunded",
            refund_tx_sig: txSig,
          },
        }),
      });
      const patchJson = (await patchRes.json()) as { bounty?: BountyRecord };
      if (patchJson.bounty) {
        onUpdated(patchJson.bounty);
      } else {
        onRefresh();
      }
      setFeedbackByPda((prev) => ({
        ...prev,
        [bounty.bounty_pda]: {
          ok: true,
          message: `Reclaimed ${bounty.reward_sol} SOL from expired escrow.`,
        },
      }));
    } catch (err) {
      setFeedbackByPda((prev) => ({
        ...prev,
        [bounty.bounty_pda]: {
          ok: false,
          message: err instanceof Error ? err.message : "Refund failed",
        },
      }));
    } finally {
      setBusyPda(null);
    }
  }

  const nowSec = Math.floor(Date.now() / 1000);

  return (
    <section className="rounded-2xl border border-white/10 bg-[#0d111b]/90 p-6 shadow-xl backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-white">
              Live Bounty &amp; Proof Feed
            </h2>
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
              {storageMode === "supabase"
                ? "Supabase Realtime"
                : "Local JSON Store"}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Scrape live web proofs, verify SHA-256 hashes, and settle SOL atomically
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-white/10 bg-[#07090f] p-1">
            {(["All", "Open", "Claimed", "Refunded"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  filter === tab
                    ? "bg-purple-500/25 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
            title="Refresh feed"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-[#07090f]/70 p-10 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-purple-400/70" />
          <p className="mt-3 text-sm font-semibold text-white">
            No {filter === "All" ? "" : filter.toLowerCase()} bounties yet
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Click a 1-Click Demo Preset on the left, connect Phantom on Devnet, and
            lock your first live SOL bounty escrow.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {filtered.map((bounty) => {
            const isExpired = nowSec > bounty.expires_at;
            const isCreator =
              publicKey && publicKey.toBase58() === bounty.creator;
            const isBusy = busyPda === bounty.bounty_pda;
            const badge = STATUS_BADGE[bounty.status];
            const feedback = feedbackByPda[bounty.bounty_pda];

            return (
              <article
                key={bounty.bounty_pda}
                className="rounded-2xl border border-white/10 bg-[#07090f]/90 p-5 transition hover:border-purple-500/30"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.bg}`}
                      >
                        {bounty.status === "Claimed" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {badge.label}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        PDA:{" "}
                        <a
                          href={explorerAddressUrl(bounty.bounty_pda)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-slate-300 underline decoration-slate-600 hover:text-emerald-300"
                        >
                          {shortenAddress(bounty.bounty_pda, 5)}
                        </a>
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-white">
                      {bounty.title}
                    </h3>
                  </div>

                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-right">
                    <div className="font-mono text-base font-bold text-emerald-300">
                      {bounty.reward_sol} SOL
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-emerald-400/80">
                      Escrowed
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid gap-2 rounded-xl border border-white/5 bg-white/[0.02] p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-slate-400">Target URL:</span>
                    <a
                      href={bounty.target_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-purple-300 hover:underline"
                    >
                      {bounty.target_url}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <span className="text-slate-400">Condition:</span>
                    <span className="max-w-md text-right font-medium text-slate-200">
                      {bounty.condition}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span>
                      Creator: {shortenAddress(bounty.creator)} •{" "}
                      {bounty.recipient
                        ? `Recipient: ${shortenAddress(bounty.recipient)}`
                        : "Open to any claimant"}
                    </span>
                    <span>
                      {isExpired
                        ? "Expired"
                        : `Expires ${new Date(
                            bounty.expires_at * 1000
                          ).toLocaleString()}`}
                    </span>
                  </div>
                </div>

                {bounty.proof_hash && (
                  <div className="mt-3 rounded-xl border border-purple-500/25 bg-purple-500/[0.07] p-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-purple-200">
                        On-Chain SHA-256 Proof ({bounty.proof_source || "verified"})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onPlayVoice(
                            `ClaimGuard verified ${bounty.target_url} with SHA-256 proof ${bounty.proof_hash?.slice(
                              0,
                              8
                            )}. ${bounty.reward_sol} SOL was settled to ${shortenAddress(
                              bounty.claimant || ""
                            )}.`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-purple-400/30 bg-purple-500/20 px-2 py-1 text-[11px] font-semibold text-purple-100 hover:bg-purple-500/30"
                      >
                        <Volume2 className="h-3 w-3" />
                        Play Audio Brief
                      </button>
                    </div>
                    <div className="mt-1.5 break-all font-mono text-[11px] text-emerald-300">
                      {bounty.proof_hash}
                    </div>
                    {bounty.proof_snippet && (
                      <p className="mt-2 line-clamp-3 rounded-lg bg-black/40 p-2 font-mono text-[11px] text-slate-300">
                        {bounty.proof_snippet}
                      </p>
                    )}
                  </div>
                )}

                {feedback && (
                  <div
                    className={`mt-3 rounded-xl border p-3 text-xs ${
                      feedback.ok
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                        : "border-rose-500/40 bg-rose-500/10 text-rose-200"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {feedback.ok ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                      )}
                      <div className="space-y-1">
                        <p className="font-medium">{feedback.message}</p>
                        {feedback.snippet && (
                          <p className="line-clamp-2 font-mono text-[11px] opacity-80">
                            {feedback.snippet}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                    {bounty.create_tx_sig && (
                      <a
                        href={explorerTxUrl(bounty.create_tx_sig)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 hover:text-emerald-300"
                      >
                        Create Tx <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {bounty.claim_tx_sig && (
                      <a
                        href={explorerTxUrl(bounty.claim_tx_sig)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-purple-300 hover:text-purple-200"
                      >
                        Claim Tx <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {bounty.refund_tx_sig && (
                      <a
                        href={explorerTxUrl(bounty.refund_tx_sig)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200"
                      >
                        Refund Tx <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {bounty.status === "Open" && !isExpired && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleVerifyAndClaim(bounty)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#9945FF] to-[#14F195] px-4 py-2 text-xs font-bold text-[#05070d] transition hover:opacity-90 disabled:opacity-50"
                      >
                        {isBusy ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Verifying URL...
                          </>
                        ) : (
                          <>
                            <Flame className="h-3.5 w-3.5" />
                            Verify &amp; Claim {bounty.reward_sol} SOL
                          </>
                        )}
                      </button>
                    )}

                    {bounty.status === "Open" && isExpired && isCreator && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRefundExpired(bounty)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-50"
                      >
                        {isBusy ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Refunding...
                          </>
                        ) : (
                          <>
                            <RotateCcw className="h-3.5 w-3.5" />
                            Refund Expired SOL
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

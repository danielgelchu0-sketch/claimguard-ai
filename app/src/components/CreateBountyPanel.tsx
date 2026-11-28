"use client";

import React, { useState } from "react";
import { BN, AnchorProvider } from "@coral-xyz/anchor";
import { useAnchorWallet, useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL, PublicKey, SystemProgram } from "@solana/web3.js";
import {
  PlusCircle,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Loader2,
  AlertCircle,
} from "lucide-react";
import {
  deriveBountyPdas,
  explorerTxUrl,
  getClaimGuardProgram,
  sha256BytesClient,
  sha256HexClient,
} from "@/lib/solana";
import type { BountyRecord } from "@/types/bounty";

interface CreateBountyPanelProps {
  verifierPubkey: string | null;
  onCreated: (bounty: BountyRecord) => void;
}

const DEMO_PRESETS = [
  {
    label: "Solana Docs Check",
    title: "Verify Solana Developer Documentation Live",
    targetUrl: "https://solana.com/docs",
    condition: 'contains: "Solana", "Developer"',
    rewardSol: "0.02",
    deadlineMinutes: "60",
  },
  {
    label: "Example.com Proof",
    title: "Verify Example Domain Proof String",
    targetUrl: "https://example.com",
    condition: 'contains: "Example Domain"',
    rewardSol: "0.01",
    deadlineMinutes: "30",
  },
  {
    label: "Anchor GitHub Check",
    title: "Confirm Anchor Framework Repo Page",
    targetUrl: "https://github.com/solana-foundation/anchor",
    condition: 'contains: "Anchor", "Solana"',
    rewardSol: "0.05",
    deadlineMinutes: "1440",
  },
];

export function CreateBountyPanel({
  verifierPubkey,
  onCreated,
}: CreateBountyPanelProps) {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const anchorWallet = useAnchorWallet();

  const [title, setTitle] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [condition, setCondition] = useState("");
  const [rewardSol, setRewardSol] = useState("0.02");
  const [deadlineMinutes, setDeadlineMinutes] = useState("60");
  const [recipientInput, setRecipientInput] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastTxSig, setLastTxSig] = useState<string | null>(null);

  function applyPreset(preset: (typeof DEMO_PRESETS)[number]) {
    setTitle(preset.title);
    setTargetUrl(preset.targetUrl);
    setCondition(preset.condition);
    setRewardSol(preset.rewardSol);
    setDeadlineMinutes(preset.deadlineMinutes);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLastTxSig(null);

    if (!publicKey || !anchorWallet) {
      setError("Connect Phantom or Solflare on Solana Devnet first.");
      return;
    }

    if (!verifierPubkey) {
      setError("Server verifier key is not configured in .env.local.");
      return;
    }

    const cleanUrl = targetUrl.trim();
    const cleanCondition = condition.trim();
    const cleanTitle = title.trim() || `Web Bounty for ${cleanUrl}`;

    if (!cleanUrl.startsWith("http://") && !cleanUrl.startsWith("https://")) {
      setError("Target URL must start with http:// or https://");
      return;
    }

    if (!cleanCondition || cleanCondition.length > 200) {
      setError("Proof condition must be between 1 and 200 characters.");
      return;
    }

    const rewardFloat = Number(rewardSol);
    if (!Number.isFinite(rewardFloat) || rewardFloat < 0.001) {
      setError("Reward must be at least 0.001 SOL.");
      return;
    }

    const minutes = Number(deadlineMinutes);
    if (!Number.isFinite(minutes) || minutes < 1) {
      setError("Deadline must be at least 1 minute from now.");
      return;
    }

    let recipientPubkey: PublicKey | null = null;
    if (recipientInput.trim()) {
      try {
        recipientPubkey = new PublicKey(recipientInput.trim());
      } catch {
        setError("Designated recipient must be a valid Solana public key.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const bountyIdNum = Date.now();
      const bountyId = new BN(bountyIdNum);
      const rewardLamports = Math.round(rewardFloat * LAMPORTS_PER_SOL);
      const expiresAt = Math.floor(Date.now() / 1000) + Math.round(minutes * 60);

      const [targetUrlHash, targetUrlHashHex] = await Promise.all([
        sha256BytesClient(cleanUrl),
        sha256HexClient(cleanUrl),
      ]);

      const verifier = new PublicKey(verifierPubkey);
      const { bountyPda, vaultPda } = deriveBountyPdas(publicKey, bountyId);

      const program = getClaimGuardProgram(
        connection,
        anchorWallet as AnchorProvider["wallet"]
      );

      const txSig = await program.methods
        .createBounty(
          bountyId,
          new BN(rewardLamports),
          targetUrlHash,
          cleanCondition,
          new BN(expiresAt),
          recipientPubkey,
          verifier
        )
        .accountsPartial({
          creator: publicKey,
          bounty: bountyPda,
          vault: vaultPda,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      const nowIso = new Date().toISOString();
      const record: BountyRecord = {
        bounty_pda: bountyPda.toBase58(),
        vault_pda: vaultPda.toBase58(),
        bounty_id: bountyId.toString(),
        creator: publicKey.toBase58(),
        recipient: recipientPubkey ? recipientPubkey.toBase58() : null,
        verifier: verifier.toBase58(),
        title: cleanTitle,
        target_url: cleanUrl,
        target_url_hash: targetUrlHashHex,
        condition: cleanCondition,
        reward_sol: rewardFloat,
        reward_lamports: rewardLamports,
        expires_at: expiresAt,
        status: "Open",
        claimant: null,
        proof_hash: null,
        proof_snippet: null,
        proof_source: null,
        create_tx_sig: txSig,
        claim_tx_sig: null,
        refund_tx_sig: null,
        created_at: nowIso,
        updated_at: nowIso,
      };

      const saveRes = await fetch("/api/bounties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });

      if (!saveRes.ok) {
        throw new Error("On-chain escrow succeeded, but failed to persist feed metadata.");
      }

      setLastTxSig(txSig);
      onCreated(record);
      setTitle("");
      setTargetUrl("");
      setCondition("");
      setRecipientInput("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create on-chain bounty"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-[#0d111b]/90 p-6 shadow-xl backdrop-blur">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/15 text-purple-300 ring-1 ring-purple-500/30">
            <PlusCircle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Create Bounty Escrow</h2>
            <p className="text-xs text-slate-400">
              Lock SOL in a deterministic Anchor PDA vault on Devnet
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
          <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
          1-Click Demo Presets
        </div>
        <div className="flex flex-wrap gap-2">
          {DEMO_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-emerald-400/40 hover:bg-emerald-500/10 hover:text-emerald-200"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Bounty Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Fix broken Devnet link on Solana docs"
            className="w-full rounded-xl border border-white/10 bg-[#07090f] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-purple-500/60"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Target URL <span className="text-rose-400">*</span>
          </label>
          <input
            type="url"
            required
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder="https://solana.com/docs"
            className="w-full rounded-xl border border-white/10 bg-[#07090f] px-3.5 py-2.5 font-mono text-xs text-white placeholder-slate-500 outline-none transition focus:border-purple-500/60"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            SHA-256 hash of this exact URL is locked immutably on-chain.
          </p>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Verification Condition <span className="text-rose-400">*</span>
          </label>
          <textarea
            required
            rows={2}
            maxLength={200}
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            placeholder='e.g. contains: "Solana", "Developer" (max 200 chars)'
            className="w-full rounded-xl border border-white/10 bg-[#07090f] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-purple-500/60"
          />
          <div className="mt-1 flex justify-between text-[11px] text-slate-500">
            <span>Tip: quote exact required phrases or use contains: term1, term2</span>
            <span>{condition.length}/200</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              SOL Reward <span className="text-rose-400">*</span>
            </label>
            <input
              type="number"
              step="0.001"
              min="0.001"
              required
              value={rewardSol}
              onChange={(e) => setRewardSol(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#07090f] px-3.5 py-2.5 font-mono text-sm text-emerald-300 outline-none transition focus:border-emerald-500/60"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Deadline (Minutes) <span className="text-rose-400">*</span>
            </label>
            <select
              value={deadlineMinutes}
              onChange={(e) => setDeadlineMinutes(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#07090f] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-purple-500/60"
            >
              <option value="2">2 mins (expiration test)</option>
              <option value="15">15 mins</option>
              <option value="60">1 hour</option>
              <option value="1440">24 hours</option>
              <option value="10080">7 days</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Designated Recipient Wallet{" "}
            <span className="text-slate-500">(optional — blank = open bounty)</span>
          </label>
          <input
            type="text"
            value={recipientInput}
            onChange={(e) => setRecipientInput(e.target.value)}
            placeholder="Optional Solana Pubkey"
            className="w-full rounded-xl border border-white/10 bg-[#07090f] px-3.5 py-2.5 font-mono text-xs text-white placeholder-slate-500 outline-none transition focus:border-purple-500/60"
          />
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {lastTxSig && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
            <span className="flex items-center gap-1.5 font-medium">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Escrow locked on Devnet!
            </span>
            <a
              href={explorerTxUrl(lastTxSig)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold underline hover:text-white"
            >
              View Tx <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#9945FF] to-[#14F195] px-4 py-3 text-sm font-bold text-[#05070d] shadow-lg shadow-purple-900/30 transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Locking SOL in Escrow PDA...
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4" />
              Lock Bounty Escrow on Devnet
            </>
          )}
        </button>
      </form>
    </section>
  );
}

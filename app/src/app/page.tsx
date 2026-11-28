"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { createClient } from "@supabase/supabase-js";
import {
  CheckCircle2,
  Cpu,
  Database,
  ExternalLink,
  Flame,
  Shield,
  Volume2,
} from "lucide-react";
import { CreateBountyPanel } from "@/components/CreateBountyPanel";
import { BountyFeed } from "@/components/BountyFeed";
import { VoiceBriefPlayer } from "@/components/VoiceBriefPlayer";
import { explorerAddressUrl, PROGRAM_ID, shortenAddress } from "@/lib/solana";
import type { BountyRecord, SponsorHealth } from "@/types/bounty";

const WalletMultiButton = dynamic(
  async () =>
    (await import("@solana/wallet-adapter-react-ui")).WalletMultiButton,
  {
    ssr: false,
    loading: () => (
      <button
        type="button"
        className="wallet-adapter-button wallet-adapter-button-trigger"
      >
        Connect Wallet
      </button>
    ),
  }
);

export default function HomePage() {
  const [health, setHealth] = useState<SponsorHealth | null>(null);
  const [bounties, setBounties] = useState<BountyRecord[]>([]);
  const [storageMode, setStorageMode] = useState<"supabase" | "local-json">(
    "local-json"
  );

  const [voiceScript, setVoiceScript] = useState<string | null>(null);
  const [voiceMode, setVoiceMode] = useState<
    "elevenlabs-tts" | "browser-tts-fallback" | null
  >(null);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voicePlaying, setVoicePlaying] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [healthRes, bountiesRes] = await Promise.all([
        fetch("/api/health", { cache: "no-store" }),
        fetch("/api/bounties", { cache: "no-store" }),
      ]);
      if (healthRes.ok) {
        setHealth((await healthRes.json()) as SponsorHealth);
      }
      if (bountiesRes.ok) {
        const data = (await bountiesRes.json()) as {
          bounties: BountyRecord[];
          storageMode: "supabase" | "local-json";
        };
        setBounties(data.bounties || []);
        setStorageMode(data.storageMode || "local-json");
      }
    } catch {
      // Keep current state on transient poll error
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Subscribe to Supabase Realtime updates when public Supabase credentials exist
  useEffect(() => {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
    if (!supabaseUrl || !supabaseKey) return;

    const supabase = createClient(supabaseUrl, supabaseKey);
    const channel = supabase
      .channel("bounties-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bounties" },
        () => {
          loadData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadData]);

  const stopVoice = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setVoicePlaying(false);
  }, []);

  const playVoiceBrief = useCallback(
    async (text: string) => {
      stopVoice();
      setVoiceScript(text);
      setVoiceLoading(true);

      try {
        const res = await fetch("/api/voice-brief", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });

        const contentType = res.headers.get("content-type") || "";
        if (contentType.includes("audio/mpeg")) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          audioRef.current = audio;
          setVoiceMode("elevenlabs-tts");
          setVoicePlaying(true);
          audio.onended = () => {
            setVoicePlaying(false);
            URL.revokeObjectURL(url);
          };
          audio.onerror = () => {
            setVoicePlaying(false);
            URL.revokeObjectURL(url);
          };
          await audio.play();
          return;
        }

        // Fallback: Web Speech API synthesis in browser
        setVoiceMode("browser-tts-fallback");
        if (typeof window !== "undefined" && "speechSynthesis" in window) {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.rate = 1.02;
          setVoicePlaying(true);
          utterance.onend = () => setVoicePlaying(false);
          utterance.onerror = () => setVoicePlaying(false);
          window.speechSynthesis.speak(utterance);
        }
      } catch {
        setVoicePlaying(false);
      } finally {
        setVoiceLoading(false);
      }
    },
    [stopVoice]
  );

  const stats = useMemo(() => {
    const open = bounties.filter((b) => b.status === "Open");
    const claimed = bounties.filter((b) => b.status === "Claimed");
    const escrowedSol = open.reduce((acc, b) => acc + Number(b.reward_sol || 0), 0);
    const paidSol = claimed.reduce((acc, b) => acc + Number(b.reward_sol || 0), 0);
    return {
      openCount: open.length,
      claimedCount: claimed.length,
      escrowedSol: escrowedSol.toFixed(3),
      paidSol: paidSol.toFixed(3),
    };
  }, [bounties]);

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      {/* Ambient background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-purple-600/15 blur-3xl" />
        <div className="absolute top-20 right-1/5 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
      </div>

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#07090f]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#9945FF] to-[#14F195] text-[#05070d] shadow-lg shadow-purple-900/30">
              <Shield className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-white">
                  ClaimGuard <span className="text-emerald-400">AI</span>
                </h1>
                <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Solana Devnet
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Verifiable Web-to-Onchain Bounty Escrow • Anchor 1.2.2
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={explorerAddressUrl(PROGRAM_ID.toBase58())}
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-xs text-slate-300 transition hover:border-purple-400/40 hover:text-white md:inline-flex"
            >
              Program: {shortenAddress(PROGRAM_ID.toBase58(), 5)}
              <ExternalLink className="h-3.5 w-3.5 text-purple-300" />
            </a>
            <div className="shrink-0">
              <WalletMultiButton />
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6">
        {/* Sponsor Stack & KPI Bar */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-[#0d111b]/85 p-4">
            <div className="text-xs text-slate-400">Active Escrow Locked</div>
            <div className="mt-1 font-mono text-2xl font-bold text-emerald-300">
              {stats.escrowedSol} SOL
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              {stats.openCount} open bounties on Devnet
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0d111b]/85 p-4">
            <div className="text-xs text-slate-400">Verified Payouts Settled</div>
            <div className="mt-1 font-mono text-2xl font-bold text-purple-300">
              {stats.paidSol} SOL
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              {stats.claimedCount} cryptographic proofs settled
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0d111b]/85 p-4 sm:col-span-2">
            <div className="text-xs font-medium text-slate-400">
              Sponsor Integration Status
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <StatusPill
                icon={<Flame className="h-3.5 w-3.5" />}
                label="Firecrawl Scrape"
                live={health?.integrations.firecrawl ?? false}
                fallbackText="Live Fetch Fallback"
              />
              <StatusPill
                icon={<Volume2 className="h-3.5 w-3.5" />}
                label="ElevenLabs Voice"
                live={health?.integrations.elevenlabs ?? false}
                fallbackText="Browser TTS Fallback"
              />
              <StatusPill
                icon={<Database className="h-3.5 w-3.5" />}
                label="Supabase Realtime"
                live={health?.integrations.supabase ?? false}
                fallbackText="Local JSON Fallback"
              />
              <StatusPill
                icon={<Cpu className="h-3.5 w-3.5" />}
                label={
                  health?.verifierPubkey
                    ? `Verifier ${shortenAddress(health.verifierPubkey)} (${health.verifierBalanceSol.toFixed(2)} SOL)`
                    : "Verifier"
                }
                live={Boolean(health?.verifierPubkey)}
                fallbackText="Unconfigured"
              />
            </div>
          </div>
        </div>

        <VoiceBriefPlayer
          script={voiceScript}
          mode={voiceMode}
          isPlaying={voicePlaying}
          isLoading={voiceLoading}
          onReplay={() => voiceScript && playVoiceBrief(voiceScript)}
          onStop={stopVoice}
        />

        {/* Main 2-column Workspace */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <CreateBountyPanel
              verifierPubkey={health?.verifierPubkey ?? null}
              onCreated={(created) =>
                setBounties((prev) => [
                  created,
                  ...prev.filter((b) => b.bounty_pda !== created.bounty_pda),
                ])
              }
            />
          </div>

          <div className="lg:col-span-7">
            <BountyFeed
              bounties={bounties}
              storageMode={storageMode}
              onRefresh={loadData}
              onUpdated={(updated) =>
                setBounties((prev) =>
                  prev.map((b) =>
                    b.bounty_pda === updated.bounty_pda ? updated : b
                  )
                )
              }
              onPlayVoice={playVoiceBrief}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

function StatusPill({
  icon,
  label,
  live,
  fallbackText,
}: {
  icon: React.ReactNode;
  label: string;
  live: boolean;
  fallbackText: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium ${
        live
          ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
          : "border-amber-500/30 bg-amber-500/10 text-amber-200"
      }`}
    >
      {icon}
      <span>{label}:</span>
      <span className="font-semibold">
        {live ? (
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3 text-emerald-400" />
            Live
          </span>
        ) : (
          fallbackText
        )}
      </span>
    </span>
  );
}

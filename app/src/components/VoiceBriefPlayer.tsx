"use client";

import React from "react";
import { Volume2, Square, Sparkles, Radio } from "lucide-react";

interface VoiceBriefPlayerProps {
  script: string | null;
  mode: "elevenlabs-tts" | "browser-tts-fallback" | null;
  isPlaying: boolean;
  isLoading: boolean;
  onReplay: () => void;
  onStop: () => void;
}

export function VoiceBriefPlayer({
  script,
  mode,
  isPlaying,
  isLoading,
  onReplay,
  onStop,
}: VoiceBriefPlayerProps) {
  if (!script && !isLoading) return null;

  return (
    <div className="rounded-2xl border border-purple-500/30 bg-gradient-to-r from-[#131126] via-[#0e1526] to-[#0b1b22] p-4 shadow-lg shadow-purple-950/20">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl ${
              isPlaying
                ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                : "bg-purple-500/20 text-purple-300 ring-1 ring-purple-400/30"
            }`}
          >
            {isPlaying ? (
              <Radio className="h-5 w-5 animate-pulse" />
            ) : (
              <Volume2 className="h-5 w-5" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-white">
                AI Verification Voice Briefing
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                <Sparkles className="h-3 w-3 text-emerald-400" />
                {mode === "elevenlabs-tts"
                  ? "ElevenLabs Neural Audio"
                  : "Browser Speech Fallback"}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {isLoading ? "Synthesizing spoken briefing..." : script}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isPlaying ? (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              Stop
            </button>
          ) : (
            <button
              type="button"
              disabled={isLoading || !script}
              onClick={onReplay}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-50"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Replay Brief
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export type BountyStatus = "Open" | "Claimed" | "Refunded";

export interface BountyRecord {
  bounty_pda: string;
  vault_pda: string;
  bounty_id: string;
  creator: string;
  recipient: string | null;
  verifier: string;
  title: string;
  target_url: string;
  target_url_hash: string;
  condition: string;
  reward_sol: number;
  reward_lamports: number;
  expires_at: number;
  status: BountyStatus;
  claimant: string | null;
  proof_hash: string | null;
  proof_snippet: string | null;
  proof_source: string | null;
  create_tx_sig: string | null;
  claim_tx_sig: string | null;
  refund_tx_sig: string | null;
  created_at: string;
  updated_at: string;
}

export interface SponsorHealth {
  programId: string;
  cluster: string;
  verifierPubkey: string | null;
  verifierBalanceSol: number;
  integrations: {
    firecrawl: boolean;
    elevenlabs: boolean;
    supabase: boolean;
  };
}

export interface VerifyResult {
  verified: boolean;
  reason: string;
  scrapeMode: "firecrawl" | "live-fetch-fallback" | "mock-fallback";
  matchedTerms: string[];
  missingTerms: string[];
  proofHashHex: string | null;
  proofSnippet: string;
  executedOnChain: boolean;
  txSignature?: string;
  explorerUrl?: string;
  serializedTransaction?: string;
  voiceScript: string;
  bounty?: BountyRecord;
}

import { Connection, LAMPORTS_PER_SOL } from "@solana/web3.js";
import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/bounty-store";
import {
  getVerifierKeypairFromEnv,
  PROGRAM_ID,
  RPC_URL,
} from "@/lib/solana";

export const dynamic = "force-dynamic";

export async function GET() {
  const verifierKp = getVerifierKeypairFromEnv();
  const verifierPubkey =
    verifierKp?.publicKey.toBase58() ||
    process.env.NEXT_PUBLIC_VERIFIER_PUBKEY ||
    null;

  let verifierBalanceSol = 0;
  if (verifierKp) {
    try {
      const connection = new Connection(RPC_URL, "confirmed");
      const lamports = await connection.getBalance(verifierKp.publicKey);
      verifierBalanceSol = lamports / LAMPORTS_PER_SOL;
    } catch {
      verifierBalanceSol = 0;
    }
  }

  return NextResponse.json({
    programId: PROGRAM_ID.toBase58(),
    cluster: "devnet",
    verifierPubkey,
    verifierBalanceSol,
    integrations: {
      firecrawl: Boolean(process.env.FIRECRAWL_API_KEY?.trim()),
      elevenlabs: Boolean(process.env.ELEVENLABS_API_KEY?.trim()),
      supabase: isSupabaseConfigured(),
    },
  });
}

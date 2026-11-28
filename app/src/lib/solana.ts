import { AnchorProvider, BN, Idl, Program } from "@coral-xyz/anchor";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import claimguardIdl from "@/idl/claimguard.json";

export const PROGRAM_ID = new PublicKey(
  process.env.NEXT_PUBLIC_CLAINGUARD_PROGRAM_ID ||
    "FoMoZrV1KYRMWth1XzVrktD6m8Y4ToujeMNj9qS7MB2o"
);

export const RPC_URL =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.devnet.solana.com";

export const BOUNTY_SEED = Buffer.from("bounty");
export const VAULT_SEED = Buffer.from("vault");

export function deriveBountyPdas(
  creator: PublicKey,
  bountyId: BN | number | string
): { bountyPda: PublicKey; vaultPda: PublicKey } {
  const idBn = BN.isBN(bountyId) ? bountyId : new BN(bountyId.toString());
  const [bountyPda] = PublicKey.findProgramAddressSync(
    [BOUNTY_SEED, creator.toBuffer(), idBn.toArrayLike(Buffer, "le", 8)],
    PROGRAM_ID
  );
  const [vaultPda] = PublicKey.findProgramAddressSync(
    [VAULT_SEED, bountyPda.toBuffer()],
    PROGRAM_ID
  );
  return { bountyPda, vaultPda };
}

export async function sha256BytesClient(input: string): Promise<number[]> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest));
}

export async function sha256HexClient(input: string): Promise<string> {
  const bytes = await sha256BytesClient(input);
  return bytes.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function getClaimGuardProgram(
  connection: Connection,
  wallet?: AnchorProvider["wallet"]
): Program {
  const dummyWallet =
    wallet ??
    ({
      publicKey: PublicKey.default,
      signTransaction: async <T>(tx: T) => tx,
      signAllTransactions: async <T>(txs: T[]) => txs,
    } as unknown as AnchorProvider["wallet"]);

  const provider = new AnchorProvider(connection, dummyWallet, {
    commitment: "confirmed",
  });
  return new Program(claimguardIdl as Idl, provider);
}

export function getVerifierKeypairFromEnv(): Keypair | null {
  const raw = process.env.VERIFIER_SECRET_KEY?.trim();
  if (!raw) return null;

  try {
    if (raw.startsWith("[")) {
      const bytes = Uint8Array.from(JSON.parse(raw) as number[]);
      return Keypair.fromSecretKey(bytes);
    }
    const bs58Bytes = Buffer.from(raw, "base64");
    if (bs58Bytes.length === 64) {
      return Keypair.fromSecretKey(bs58Bytes);
    }
  } catch {
    return null;
  }
  return null;
}

export function shortenAddress(address: string, chars = 4): string {
  if (!address || address.length <= chars * 2 + 3) return address;
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

export function explorerTxUrl(signature: string): string {
  return `https://explorer.solana.com/tx/${signature}?cluster=devnet`;
}

export function explorerAddressUrl(address: string): string {
  return `https://explorer.solana.com/address/${address}?cluster=devnet`;
}

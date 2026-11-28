import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { promises as fs } from "fs";
import path from "path";
import type { BountyRecord } from "@/types/bounty";

const STORE_PATH = path.join(process.cwd(), ".claimguard-store.json");

let memoryStore: BountyRecord[] = [];

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  );
}

export function getSupabaseClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;
  return createClient(url, anonKey);
}

async function readLocalStore(): Promise<BountyRecord[]> {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as BountyRecord[];
    if (Array.isArray(parsed)) {
      memoryStore = parsed;
      return parsed;
    }
  } catch {
    // File does not exist yet; fall back to in-memory store.
  }
  return memoryStore;
}

async function writeLocalStore(records: BountyRecord[]): Promise<void> {
  memoryStore = records;
  try {
    await fs.writeFile(STORE_PATH, JSON.stringify(records, null, 2), "utf-8");
  } catch {
    // Ignore filesystem errors on read-only serverless targets; memoryStore remains intact.
  }
}

export async function listBounties(): Promise<{
  bounties: BountyRecord[];
  storageMode: "supabase" | "local-json";
}> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("bounties")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) {
      return { bounties: data as BountyRecord[], storageMode: "supabase" };
    }
  }

  const local = await readLocalStore();
  const sorted = [...local].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  return { bounties: sorted, storageMode: "local-json" };
}

export async function upsertBounty(
  record: BountyRecord
): Promise<{ bounty: BountyRecord; storageMode: "supabase" | "local-json" }> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("bounties")
      .upsert(record, { onConflict: "bounty_pda" })
      .select()
      .single();
    if (!error && data) {
      return { bounty: data as BountyRecord, storageMode: "supabase" };
    }
  }

  const local = await readLocalStore();
  const idx = local.findIndex((b) => b.bounty_pda === record.bounty_pda);
  if (idx >= 0) {
    local[idx] = { ...local[idx], ...record, updated_at: new Date().toISOString() };
  } else {
    local.unshift(record);
  }
  await writeLocalStore(local);
  return { bounty: record, storageMode: "local-json" };
}

export async function patchBounty(
  bountyPda: string,
  updates: Partial<BountyRecord>
): Promise<BountyRecord | null> {
  const patchedAt = new Date().toISOString();
  const supabase = getSupabaseClient();

  if (supabase) {
    const { data, error } = await supabase
      .from("bounties")
      .update({ ...updates, updated_at: patchedAt })
      .eq("bounty_pda", bountyPda)
      .select()
      .single();
    if (!error && data) {
      return data as BountyRecord;
    }
  }

  const local = await readLocalStore();
  const idx = local.findIndex((b) => b.bounty_pda === bountyPda);
  if (idx < 0) return null;
  local[idx] = { ...local[idx], ...updates, updated_at: patchedAt };
  await writeLocalStore(local);
  return local[idx];
}

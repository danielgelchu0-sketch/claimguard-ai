import { NextRequest, NextResponse } from "next/server";
import { listBounties, patchBounty, upsertBounty } from "@/lib/bounty-store";
import type { BountyRecord } from "@/types/bounty";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await listBounties();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load bounties" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as BountyRecord;
    if (!body.bounty_pda || !body.creator || !body.target_url || !body.condition) {
      return NextResponse.json(
        { error: "Missing required bounty metadata fields" },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const record: BountyRecord = {
      ...body,
      status: body.status || "Open",
      created_at: body.created_at || now,
      updated_at: now,
    };

    const result = await upsertBounty(record);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to save bounty" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      bounty_pda: string;
      updates: Partial<BountyRecord>;
    };
    if (!body.bounty_pda || !body.updates) {
      return NextResponse.json(
        { error: "bounty_pda and updates are required" },
        { status: 400 }
      );
    }
    const updated = await patchBounty(body.bounty_pda, body.updates);
    return NextResponse.json({ bounty: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update bounty" },
      { status: 500 }
    );
  }
}

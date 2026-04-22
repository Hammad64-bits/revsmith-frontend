import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "../../../../../../supabase/server";

export const dynamic = 'force-dynamic';

function isValidUuid(value: string | null | undefined): boolean {
  if (!value) return false;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(value);
}

export async function GET(req: NextRequest) {
  try {
    const authClient = await createClient();
    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser();

    if (authError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const organizationId = user?.user_metadata?.organization_id as string | undefined;
    if (!organizationId) {
      return NextResponse.json({ error: "Organization not found" }, { status: 400 });
    }

    const { searchParams } = new URL(req.url);
    const p_user_id = searchParams.get("p_user_id");

    if (!isValidUuid(p_user_id)) {
      return NextResponse.json({ error: "Invalid or missing user ID" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data, error } = await admin.rpc("user_occupancy", {
      p_user_id,
    });
    if (error) {
      console.error("[RPC Error:user_occupancy]", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ data: data[0].occupancy ?? null });
  } catch (e: any) {
    console.error("[HumanAnalytics:UserOccupancy]", e);
    return NextResponse.json({ error: e?.message || "Unexpected error" }, { status: 500 });
  }
}


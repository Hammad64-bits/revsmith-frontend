import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "../../../../../../supabase/server";
import { convertToUTC, isIsoDateString } from "@/utils/time-conversion";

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
    const p_from_date_raw = searchParams.get("p_from_date");
    const p_to_date_raw = searchParams.get("p_to_date");

    if (!isValidUuid(p_user_id)) {
      return NextResponse.json({ error: "Invalid or missing user ID" }, { status: 400 });
    }

    if (!isIsoDateString(p_from_date_raw) || !isIsoDateString(p_to_date_raw)) {
      return NextResponse.json({ error: "Invalid or missing date range" }, { status: 400 });
    }

    // Convert local time to UTC
    const p_from_date = convertToUTC(p_from_date_raw);
    const p_to_date = convertToUTC(p_to_date_raw);

    const admin = createAdminClient();
    const { data, error } = await admin.rpc("resolution_time_human", {
      p_user_id,
      p_from_date,
      p_to_date,
    });
    if (error) {
      console.error("[RPC Error:resolution_time_human]", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data: data[0].resolution_time ?? null });
  } catch (e: any) {
    console.error("[HumanAnalytics:ResolutionTimeHuman]", e);
    return NextResponse.json({ error: e?.message || "Unexpected error" }, { status: 500 });
  }
}


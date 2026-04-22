import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "../../../../../supabase/server";
import { convertToUTC, isIsoDateString } from "@/utils/time-conversion";

export const dynamic = 'force-dynamic';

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
    const p_from_date_raw = searchParams.get("p_from_date");
    const p_to_date_raw = searchParams.get("p_to_date");

    if (!isIsoDateString(p_from_date_raw) || !isIsoDateString(p_to_date_raw)) {
      return NextResponse.json({ error: "Invalid or missing date range" }, { status: 400 });
    }

    // Convert local time to UTC
    const p_from_date = convertToUTC(p_from_date_raw);
    const p_to_date = convertToUTC(p_to_date_raw);

    const admin = createAdminClient();
    const { data, error } = await admin.rpc("avg_response_time_per_org", {
      p_organization_id: organizationId,
      p_from_date,
      p_to_date,
      p_channel: null,
    });

    if (error) {
      console.error("[RPC Error:avg_response_time_per_org]", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data: data ?? null });
  } catch (e: any) {
    console.error("[HumanAnalytics:AvgResponseTimePerOrg]", e);
    return NextResponse.json({ error: e?.message || "Unexpected error" }, { status: 500 });
  }
}


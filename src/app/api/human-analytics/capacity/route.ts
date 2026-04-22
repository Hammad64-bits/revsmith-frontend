import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "../../../../../supabase/server";
import { convertToUTC, isIsoDateString } from "@/utils/time-conversion";

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    // Use auth client to get the caller and their organization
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
    const p_start_time_raw = searchParams.get("p_start_time");
    const p_end_time_raw = searchParams.get("p_end_time");

    if (!isIsoDateString(p_start_time_raw) || !isIsoDateString(p_end_time_raw)) {
      return NextResponse.json({ error: "Invalid or missing date range" }, { status: 400 });
    }

    // Convert local time to UTC
    const p_from_date = convertToUTC(p_start_time_raw);
    const p_to_date = convertToUTC(p_end_time_raw);

    // Use admin client for RPC to avoid RLS blocking aggregated results
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("get_capacity", {
      p_organization_id: organizationId,
      p_from_date,
      p_to_date,
    });

    if (error) {
      console.error("[RPC Error:get_capacity]", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data: data ?? [] });
  } catch (e: any) {
    console.error("[HumanAnalytics:Capacity]", e);
    return NextResponse.json({ error: e?.message || "Unexpected error" }, { status: 500 });
  }
}


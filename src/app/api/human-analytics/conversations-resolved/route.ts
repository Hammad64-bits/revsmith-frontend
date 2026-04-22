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
    const p_start_time_raw = searchParams.get("p_start_time");
    const p_end_time_raw = searchParams.get("p_end_time");

    if (!isIsoDateString(p_start_time_raw) || !isIsoDateString(p_end_time_raw)) {
      return NextResponse.json({ error: "Invalid or missing date range" }, { status: 400 });
    }

    // Convert local time to UTC
    const p_start_time = convertToUTC(p_start_time_raw);
    const p_end_time = convertToUTC(p_end_time_raw);

    // Use admin client to query conversations table directly
    const admin = createAdminClient();
    const { count, error } = await admin
      .from("conversations")
      .select("*", { count: "exact", head: true })
      .eq("organization_id", organizationId)
      .eq("is_closed", true)
      .eq("status", "human")
      .gte("closed_at", p_start_time)
      .lte("closed_at", p_end_time);

    if (error) {
      console.error("[Error:conversations_resolved]", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data: count ?? 0 });
  } catch (e: any) {
    console.error("[HumanAnalytics:ConversationsResolved]", e);
    return NextResponse.json({ error: e?.message || "Unexpected error" }, { status: 500 });
  }
}


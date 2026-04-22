import { NextRequest, NextResponse } from "next/server";
import { getInboxService } from "@/server-side-logic/service/inbox.service";
import { createClient } from "@/../../supabase/server";

export async function POST(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const page = Number(url.searchParams.get("page") || 0);
    const pageSize = Number(url.searchParams.get("pageSize") || 20);
    const filters = await req.json();

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser() as { data: { user: any } };

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get org info + role
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("organization_id, role")
      .eq("user_id", user.id)
      .single();

    if (userError) throw userError;

    const orgId = userData.organization_id;
    const userRole = userData.role;
    const inboxService = getInboxService();

    const result = await inboxService.list(
      orgId,
      {
        ...filters,
        userId: user.id,
        userRole,
      },
      page,
      pageSize
    );
    return NextResponse.json(result);
  } catch (err: any) {
    console.error("Inbox route error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to fetch inbox" },
      { status: 500 }
    );
  }
}

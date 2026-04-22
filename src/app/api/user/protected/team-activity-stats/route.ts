import { NextRequest, NextResponse } from "next/server";
import { createClient } from "../../../../../../supabase/server";
import { createAdminClient } from "../../../../../../supabase/server";

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    // Authenticate user and get organization ID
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

    // Use admin client to query with service role
    const admin = createAdminClient();

    // Get queued conversations count (all statuses, filtered by organization_id only)
    const { count: queuedCount, error: queueError } = await admin
      .from("conversation_queue")
      .select("*", { count: "exact", head: true })
      .eq("organization_id", organizationId);

    if (queueError) {
      console.error("[Error:team-activity-stats:queued]", queueError);
      return NextResponse.json({ error: queueError.message }, { status: 500 });
    }

    // Get sum of handed_off_count for users in the organization (excluding owner and admin roles, same as ActivityTable)
    const { data: allUsersData, error: usersError } = await admin
      .from("users")
      .select("handed_off_count, role")
      .eq("organization_id", organizationId);

    if (usersError) {
      console.error("[Error:team-activity-stats:users]", usersError);
      return NextResponse.json({ error: usersError.message }, { status: 500 });
    }

    // Filter users to exclude owner and admin roles (same as ActivityTable filter)
    const usersData = allUsersData?.filter((user: any) => user.role !== 'owner' && user.role !== 'admin') ?? [];

    // Calculate sum of handed_off_count (open conversations) for team members only
    const handledByHumans = usersData.reduce((sum: number, user: any) => {
      const count = user.handed_off_count ?? 0;
      return sum + Number(count);
    }, 0);

    return NextResponse.json({
      queuedConversations: queuedCount ?? 0,
      handledByHumans: handledByHumans,
    });
  } catch (e: any) {
    console.error("[TeamActivityStats]", e);
    return NextResponse.json({ error: e?.message || "Unexpected error" }, { status: 500 });
  }
}


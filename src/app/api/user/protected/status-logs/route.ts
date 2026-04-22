import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "../../../../../../supabase/server";

export async function POST(request: NextRequest) {
  try {
    const { userIds } = await request.json();

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json({ error: 'User IDs array is required' }, { status: 400 });
    }

    const supabase = createAdminClient();

    // Get latest status log for each user
    const { data: statusLogs, error: statusLogError } = await supabase
      .from('user_status_log')
      .select('user_id, created_at')
      .in('user_id', userIds)
      .order('created_at', { ascending: false });

    if (statusLogError) {
      console.error('Error fetching status logs:', statusLogError);
      return NextResponse.json({ error: statusLogError.message }, { status: 500 });
    }

    // Create a map of user_id to latest created_at timestamp
    const latestStatusMap = new Map<string, string>();
    if (statusLogs) {
      statusLogs.forEach((log: any) => {
        const userId = log.user_id;
        // Only set if not already set (since ordered by created_at desc, first is latest)
        if (!latestStatusMap.has(userId)) {
          latestStatusMap.set(userId, log.created_at);
        }
      });
    }

    // Convert Map to object for JSON response
    const result: Record<string, string | null> = {};
    userIds.forEach((userId: string) => {
      result[userId] = latestStatusMap.get(userId) || null;
    });

    return NextResponse.json({ statusLogs: result });
  } catch (error: any) {
    console.error('Error in status-logs API:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}


import { NextRequest,NextResponse } from "next/server";
import { createAdminClient } from "../../../../../../supabase/server";

export async function POST(request: NextRequest) {
    const { userId, role } = await request.json();
    const { data: userData } = await createAdminClient().auth.admin.getUserById(userId);
    const metadata = userData.user?.user_metadata;
    if (!metadata) {
        return NextResponse.json({ error: 'User metadata not found' }, { status: 400 });
    }

    metadata['role'] = role;
    const { data, error } = await createAdminClient().auth.admin.updateUserById(userId, { user_metadata: metadata })

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(data);
}
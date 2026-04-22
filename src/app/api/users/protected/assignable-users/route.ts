import { NextRequest, NextResponse } from "next/server";
import { createClient } from "../../../../../../supabase/server";
import { createAdminClient } from "../../../../../../supabase/server";
import { UserStatus } from "@/server-side-logic/models/user.repository";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { organizationId } = body;

        if (!organizationId) {
            return NextResponse.json(
                { error: "Organization ID is required" },
                { status: 400 }
            );
        }

        const supabase = await createClient();
        const { data: { session } } = await supabase.auth.getSession();

        if (!session) {
            return NextResponse.json(
                { error: "Authentication required" },
                { status: 401 }
            );
        }

        // Query users table for assignable users
        // Filter: status = 'available'
        const { data: allUsers, error } = await supabase
            .from("users")
            .select("user_id, organization_id, status, handed_off_count, max_conversations_count, role")
            .eq("organization_id", organizationId)
            .eq("status", UserStatus.AVAILABLE);

        if (error) {
            console.error("Error fetching assignable users:", error);
            return NextResponse.json(
                { error: "Failed to fetch assignable users" },
                { status: 500 }
            );
        }

        // Filter by capacity: handed_off_count < max_conversations_count (at least 1 slot available)
        const users = (allUsers || []).filter(
            (user: any) => user.handed_off_count < user.max_conversations_count
        );

        if (!users || users.length === 0) {
            return NextResponse.json([]);
        }

        // Get user details from auth.users for email and full_name
        const userIds = users.map((u: any) => u.user_id).filter(Boolean);
        
        if (userIds.length === 0) {
            return NextResponse.json([]);
        }

        // Use admin client to fetch auth user details
        const adminClient = createAdminClient();
        const { data: authUsers, error: authError } = await adminClient.auth.admin.listUsers();
        
        if (authError) {
            console.error("Error fetching auth users:", authError);
            // Fallback: return users without email/full_name
            return NextResponse.json(
                users.map((u: any) => ({
                    user_id: u.user_id,
                    role: u.role,
                    full_name: null,
                    email: null,
                }))
            );
        }

        // Match users with their auth data
        const assignableUsers = users
            .map((user: any) => {
                const authUser = authUsers?.users.find(
                    (au: any) => au.id === user.user_id
                );
                
                return {
                    user_id: user.user_id,
                    role: user.role,
                    full_name: authUser?.user_metadata?.full_name || null,
                    email: authUser?.email || null,
                };
            })
            .filter((user: any) => user.user_id); // Ensure user_id exists

        return NextResponse.json(assignableUsers);
    } catch (error: any) {
        console.error("Error in assignable users API:", error);
        return NextResponse.json(
            { error: error.message || "Failed to fetch assignable users" },
            { status: 500 }
        );
    }
}


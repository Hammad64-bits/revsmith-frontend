import { NextRequest, NextResponse } from "next/server";
import { integrationService } from "@/server-side-logic/service/integration.service";
import { createClient } from "../../../../../../supabase/server";

// export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
    try {
        // Get user authentication
        const supabase = await createClient();
        const { data: { session } } = await supabase.auth.getSession();

        if (!session) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            );
        }

        const body = await request.json();
        const { appId, actionId } = body;

        if (!appId || !actionId) {
            return NextResponse.json(
                { error: "App ID and Action ID are required" },
                { status: 400 }
            );
        }

        // Get user_id and organization_id from session
        const userId = session.user.id;
        const organizationId = session.user.user_metadata?.organization_id;

        if (!organizationId) {
            return NextResponse.json(
                { error: "Organization ID not found in user session" },
                { status: 400 }
            );
        }

        const result = await integrationService.saveExternalAction(
            appId, 
            actionId, 
            userId, 
            organizationId
        );
        
        return NextResponse.json({
            success: true,
            data: result
        });
    } catch (error: any) {
        console.error("Error saving action:", error);
        return NextResponse.json(
            { error: error.message || "Failed to save action" },
            { status: 500 }
        );
    }
} 
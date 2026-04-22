import { NextRequest, NextResponse } from "next/server";
import { integrationService } from "@/server-side-logic/service/integration.service";

export async function DELETE(request: NextRequest) {
    try {
        const body = await request.json();
        const { integrationActionId, agentId, appName } = body;

        if (!integrationActionId) {
            return NextResponse.json(
                { error: "Integration Action ID is required" },
                { status: 400 }
            );
        }

        const result = await integrationService.deleteExternalAction(integrationActionId, agentId, appName);
        
        return NextResponse.json({
            success: true,
            data: result
        });
    } catch (error: any) {
        console.error("Error deleting action:", error);
        return NextResponse.json(
            { error: error.message || "Failed to delete action" },
            { status: 500 }
        );
    }
} 
import { NextRequest, NextResponse } from "next/server";
import { integrationService } from "@/server-side-logic/service/integration.service";
import { getIntegrationManager } from "@/server-side-logic/models/integration.repository";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { agentId, appName } = body;

        if (!agentId || !appName) {
            return NextResponse.json(
                { error: "Agent ID and App Name are required" },
                { status: 400 }
            );
        }


        const { savedActions, unsavedActions, isConnected, integrationId } = await integrationService.getActionsListByAppName(agentId, appName);
        
        return NextResponse.json({
            success: true,
            data: {
                savedActions,
                unsavedActions,
                integrationId,
                isConnected
            }
        });
    } catch (error: any) {
        console.error("Error getting app actions:", error);
        return NextResponse.json(
            { error: error.message || "Failed to get app actions" },
            { status: 500 }
        );
    }
} 
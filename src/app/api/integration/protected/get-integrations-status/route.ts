import { NextRequest, NextResponse } from "next/server";
import { integrationService } from "@/server-side-logic/service/integration.service";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { agentId } = body;

        if (!agentId) {
            return NextResponse.json(
                { error: "Agent ID is required" },
                { status: 400 }
            );
        }

        // Define available apps to check
        const availableApps = ['shopify', 'calendly','freshdesk'];
        
        // Get status for all apps in parallel (much faster than sequential)
        const integrationsStatusPromises = availableApps.map(async (appName) => {
            // Use service to get actions data which includes connection status
            const { savedActions, unsavedActions, isConnected, integrationId } = await integrationService.getActionsListByAppName(agentId, appName);
            
            // An app is connected if there are either saved or unsaved actions (meaning integration exists)
            // If no integration exists, both arrays would be empty
            const savedActionsCount = savedActions.length;
            const totalActionsCount = savedActions.length + unsavedActions.length;
            
            return {
                appName,
                isConnected,
                integrationId: integrationId || undefined, // Use actual integrationId from service
                savedActionsCount,
                totalActionsCount
            };
        });
        
        // Execute all queries in parallel
        const integrationsStatus = await Promise.all(integrationsStatusPromises);
        
        return NextResponse.json({
            success: true,
            data: integrationsStatus
        });
    } catch (error: any) {
        console.error("Error getting integrations status:", error);
        return NextResponse.json(
            { error: error.message || "Failed to get integrations status" },
            { status: 500 }
        );
    }
} 
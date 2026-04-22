import api from "@/app/api/axiosWrapper";
import { NextRequest, NextResponse } from "next/server";
import { integrationService } from "@/server-side-logic/service/integration.service";

export async function DELETE(request: NextRequest) {
    try {
        const body = await request.json();
        const { appId, connectionId, appName, agentId } = body;

        if (!appId || !connectionId || !appName || !agentId) {
            return NextResponse.json(
                { success: false, error: "Missing required parameters: appId, connectionId, or appName" },
                { status: 400 }
            );
        }

        // First, disconnect from Nango
        const nangoResponse = await api.post('/tools/disconnect-app', {
            app_name: appName,
            connection_id: connectionId
        });

        if (!nangoResponse.data || !(nangoResponse.data as any).success) {
            return NextResponse.json(
                { success: false, error: "Failed to disconnect from Nango" },
                { status: 500 }
            );
        }

        await integrationService.removeApp(appId, agentId, appName); 

        return NextResponse.json(
            { success: true, message: "App disconnected successfully" },
            { status: 200 }
        );

    } catch (error) {
        console.error("Error in delete-app route:", error);
        return NextResponse.json(
            { success: false, error: "Internal server error" },
            { status: 500 }
        );
    }
}
import { NextRequest, NextResponse } from "next/server";
import { agentService } from "@/server-side-logic/service/agent.service";

export async function POST(request: NextRequest) {
    try {
        const { agentId, isHandover } = await request.json()

        if ( !agentId || isHandover === undefined || isHandover === null ) {
            return NextResponse.json(
                { error: "agentId and isHandover are required" },
                { status: 400 }
            );
        }
        await agentService.handoverConversations(agentId, isHandover)
        return NextResponse.json({ message: `Human handoff ${isHandover ? 'enabled' : 'disabled'} successfully` });
        
    } catch (error: any) {
        console.error("Error in active toggle API:", error);
        return NextResponse.json(
            { error: error.message || "Failed to toggle active status" },
            { status: 500 }
        );
    }
}
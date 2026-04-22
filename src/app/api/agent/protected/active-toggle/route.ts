import { NextRequest, NextResponse } from "next/server";
import { agentService } from "@/server-side-logic/service/agent.service";

export async function POST(request: NextRequest) {
    try {
        const { agentId, isActive } = await request.json()

        if ( !agentId || isActive === undefined || isActive === null ) {
            return NextResponse.json(
                { error: "agentId and isActive are required" },
                { status: 400 }
            );
        }
        await agentService.updateActiveStatus(agentId, isActive)
        return NextResponse.json({ message: "Active status updated successfully" });
        
    } catch (error: any) {
        console.error("Error in active toggle API:", error);
        return NextResponse.json(
            { error: error.message || "Failed to toggle active status" },
            { status: 500 }
        );
    }
}
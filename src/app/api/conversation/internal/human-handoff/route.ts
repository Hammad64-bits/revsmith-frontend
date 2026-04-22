import { NextRequest, NextResponse } from "next/server";
import { conversationHandoffService } from "@/server-side-logic/service/conversation-handoff.service";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { conversationId } = body;

        if (!conversationId) {
            return NextResponse.json(
                { error: "Conversation ID is required" },
                { status: 400 }
            );
        }
        
        await conversationHandoffService.addConversationToQueue(conversationId);
        
        return NextResponse.json({ message: "Conversation handed off successfully" });
    } catch (error: any) {
        console.error("Error in human message API:", error);
        return NextResponse.json(
            { error: error.message || "Failed to send human message" },
            { status: 500 }
        );
    }
}

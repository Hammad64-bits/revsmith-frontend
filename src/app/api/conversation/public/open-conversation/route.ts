import { NextRequest, NextResponse } from "next/server";
import { conversationService } from "@/server-side-logic/service/conversation.service";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { agentId,widgetUserId } = body;

        if (!agentId || !widgetUserId ) {
            return NextResponse.json(
                { error: "Agent ID and widget user ID are required" },
                { status: 400 }
            );
        }

        const conversation = await conversationService.getOpenConversationsByWidgetUserId(widgetUserId, agentId).then((conversation) => {
            console.log("Conversation found: ", conversation);
            return conversation;
        }).catch((error) => {
            console.error("Error in getOpenConversationsByWidgetUserId:", error);
            return null;
        });

        return NextResponse.json(conversation);
    } catch (error: any) {
        console.error("Error in initiate conversation API:", error);
        return NextResponse.json(
            { error: error.message || "Failed to initiate conversation" },
            { status: 500 }
        );
    } 
}
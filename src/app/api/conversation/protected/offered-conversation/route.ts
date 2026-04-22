import { NextRequest, NextResponse } from "next/server";
import { conversationHandoffService } from "@/server-side-logic/service/conversation-handoff.service";

export async function GET(request: NextRequest) {
    try {
        const userId = new URL(request.url).searchParams.get("userId");

        if (!userId) {
            return NextResponse.json(
                { error: "User ID is required" },
                { status: 400 }
            );
        }
        
        const offeredConversations = await conversationHandoffService.getOfferedConversationByUserId(userId);
        return NextResponse.json({ offeredConversations });
    } catch (error: any) {
        return NextResponse.json(
            { error: error.message || "Failed to get offered conversations" },
            { status: 500 }
        );
    }
}

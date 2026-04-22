import { NextRequest, NextResponse } from "next/server";
import { conversationHandoffService } from "@/server-side-logic/service/conversation-handoff.service";

export async function POST(request: NextRequest) {
    try {
        // await conversationHandoffService.followUpConversations()
        return NextResponse.json({ message: "Conversations followed up successfully" });
    } catch (error: any) {
        console.error("Error in conversation queue cron API:", error);
        return NextResponse.json(
            { error: error.message || "Failed to follow up conversations" },
            { status: 500 }
        );
    }
}
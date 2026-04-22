import { NextRequest, NextResponse } from "next/server";
import { conversationService } from "@/server-side-logic/service/conversation.service";

export async function POST(request: NextRequest) {
    try {
        const result = await conversationService.closeOpenConversation()
        return NextResponse.json(result);
    } catch (error: any) {
        console.error("Error in close conversation cron API:", error);
        return NextResponse.json(
            { error: error.message || "Failed to close conversation" },
            { status: 500 }
        );
    }
}
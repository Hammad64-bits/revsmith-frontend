import { NextResponse } from "next/server";
import { conversationService } from "@/server-side-logic/service/conversation.service";


export async function GET() {
    try {
        console.log("closing conversation cron")
        const result = await conversationService.closeOpenConversation();
        process.stdout.write('');
        return NextResponse.json(result);
    } catch (error: any) {
        console.error("Error in close conversation cron:", error);
        return NextResponse.json(
            { error: error.message || "Failed to close conversation" },
            { status: 500 }
        );
    }
}
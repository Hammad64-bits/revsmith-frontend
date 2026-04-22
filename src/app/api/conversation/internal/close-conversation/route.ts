import { NextRequest, NextResponse } from "next/server";
import { conversationService } from "@/server-side-logic/service/conversation.service";
import { APISource } from "@/enum/api.channel.enum";

export async function POST(request: NextRequest) {
    try {
        const { conversationId, isClosed, isHuman } = await request.json()

        if ( !conversationId || !isClosed ) {
            return NextResponse.json(
                { error: "conversationId and isClosed are required" },
                { status: 400 }
            );
        }
        const result = await conversationService.changeConversationResolution(conversationId, isClosed, isHuman ? APISource.USER : APISource.INTERNAL )
        return NextResponse.json(result);
    } catch (error: any) {
        console.error("Error in human message API:", error);
        return NextResponse.json(
            { error: error.message || "Failed to send human message" },
            { status: 500 }
        );
    }
}
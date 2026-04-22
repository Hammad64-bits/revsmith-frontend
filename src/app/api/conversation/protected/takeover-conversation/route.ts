import { NextRequest, NextResponse } from "next/server";
import { conversationHandoffService } from "@/server-side-logic/service/conversation-handoff.service";
import { APISource } from "@/enum/api.channel.enum";
import { createClient } from "../../../../../../supabase/server";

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

    
        const supabase = await createClient();
        const { data: { session } } = await supabase.auth.getSession();

        if (!session) {
            return NextResponse.json(
                { error: "Authentication required" },
                { status: 401 }
            );
        }

        const userId = session.user.id;
        
        await conversationHandoffService.changeStatusToHuman( conversationId, APISource.USER, userId );
        
        return NextResponse.json({ message: "Conversation taken over successfully" });
    } catch (error: any) {
        console.error("Error in takeover conversation API:", error);
        return NextResponse.json(
            { error: error.message || "Failed to takeover conversation" },
            { status: 500 }
        );
    }
}

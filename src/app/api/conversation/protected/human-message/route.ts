import { NextRequest, NextResponse } from "next/server";
import { conversationService } from "@/server-side-logic/service/conversation.service";
import { createClient } from "../../../../../../supabase/server";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { conversationId, message } = body;

        if (!conversationId || !message) {
            return NextResponse.json(
                { error: "Conversation ID and message are required" },
                { status: 400 }
            );
        }

        // Get current user from session
        const supabase = await createClient();
        const { data: { session } } = await supabase.auth.getSession();

        if (!session) {
            return NextResponse.json(
                { error: "Authentication required" },
                { status: 401 }
            );
        }

        const userId = session.user.id;

        // Fetch conversation to check status and assignment
        const { data: conversation, error: convError } = await supabase
            .from("conversations")
            .select("status, handed_off_to")
            .eq("id", conversationId)
            .single();

        if (convError || !conversation) {
            return NextResponse.json(
                { error: "Conversation not found" },
                { status: 404 }
            );
        }

        // Validate if conversation is in human mode
        if (conversation.status === "human") {
            // Check if user is the assigned user
            if (conversation.handed_off_to !== userId) {
                return NextResponse.json(
                    { error: "Only the assigned user can send messages in this conversation" },
                    { status: 403 }
                );
            }

            // Check user status from database
            const { data: userData, error: userError } = await supabase
                .from("users")
                .select("status")
                .eq("id", userId)
                .single();

            if (userError || !userData) {
                return NextResponse.json(
                    { error: "User data not found" },
                    { status: 404 }
                );
            }

            const invalidStatuses = ["offline", "onBreak", "unavailable"];
            if (invalidStatuses.includes(userData.status)) {
                const statusDisplay = userData.status === "offline" ? "offline" : 
                                     userData.status === "onBreak" ? "on break" : 
                                     "unavailable";
                return NextResponse.json(
                    { error: `Cannot send messages while your status is ${statusDisplay}. Please update your status first.` },
                    { status: 403 }
                );
            }
        }

        const result = await conversationService.sendHumanMessageToConversation(conversationId, message);
        
        return NextResponse.json(result);
    } catch (error: any) {
        console.error("Error in human message API:", error);
        return NextResponse.json(
            { error: error.message || "Failed to send human message" },
            { status: 500 }
        );
    }
}

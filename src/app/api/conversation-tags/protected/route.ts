import { NextRequest, NextResponse } from "next/server";
import { conversationTagService } from "@/server-side-logic/service/conversation-tag.service";
import { getConversationManager } from "@/server-side-logic/models/conversation.repository";

export async function GET(request: NextRequest) {
    const conversationId = request.nextUrl.searchParams.get("conversationId");
    if (!conversationId) {
        return NextResponse.json({ error: "Conversation ID is required" }, { status: 400 });
    }
    const tags = await conversationTagService.getConversationTags(conversationId);
    return NextResponse.json(tags);
}

export async function DELETE(request: NextRequest) {
    try {
        const conversationId = request.nextUrl.searchParams.get("conversationId");
        const tagName = request.nextUrl.searchParams.get("tagName");
        const subtag = request.nextUrl.searchParams.get("subtag");

        if (!conversationId) {
            return NextResponse.json({ error: "Conversation ID is required" }, { status: 400 });
        }

        if (tagName) {
            await conversationTagService.untagConversation(conversationId, tagName);
        } else if (subtag) {
            await conversationTagService.unsubtagConversation(conversationId, subtag);
        }

        return NextResponse.json({ message: "Tag deleted successfully" });
    } catch (error) {
        return NextResponse.json({ error: "Failed to delete tag" }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const { conversationId, tagName, subtags }: { conversationId: string, tagName: string, subtags: string[] | string } = await request.json();

        if (!conversationId) {
            return NextResponse.json({ error: "Conversation ID is required" }, { status: 400 });
        }
        const conversationManager = getConversationManager();
        const conversation = await conversationManager.getConversationById(conversationId);
        
        await conversationTagService.tagConversation(conversationId, tagName, subtags, conversation.organization_id);
        return NextResponse.json({ message: "Tag added successfully" });
    } catch (error) {
        return NextResponse.json({ error: "Failed to add tag" }, { status: 500 });
    }
}
import { NextRequest, NextResponse } from "next/server";
import { tagService } from "@/server-side-logic/service/tag.service";
import { fastApiRestApiService } from "@/server-side-logic/service/fast-api.rest-api.service";

export interface Tag {
    tagName: string;
    subTags: string[];
}

export async function GET(request: NextRequest) {
    try {
        const agentId = request.nextUrl.searchParams.get("agentId");
        console.log('agentId', agentId);
        if (!agentId) {
            return NextResponse.json({ error: "Agent ID is required" }, { status: 400 });
        }
        const tags = await tagService.getConversationTags(agentId);
        return NextResponse.json(tags);
    } catch (error) {
        return NextResponse.json({ error: "Failed to get conversation tags" }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest) {
    try {
        const id = request.nextUrl.searchParams.get("id");
        if (!id) {
            return NextResponse.json({ error: "ID is required" }, { status: 400 });
        }
        await tagService.deleteConversationTag(Number(id));
        return NextResponse.json({ message: "Conversation tag deleted successfully" });
    } catch (error) {
        return NextResponse.json({ error: "Failed to delete conversation tag" }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const { description, agentId } = await request.json();
        const tags:Tag[] = await fastApiRestApiService.getTags(description);
        await Promise.all(tags.map(tag => tagService.createOrUpdateTag(agentId, tag.tagName, tag.subTags)));
        return NextResponse.json({
            error: false, 
            success: true, 
            message: "Tags created successfully"
        });
    } catch (error) {
        return NextResponse.json({ error: "Failed to create conversation tag" }, { status: 500 });
    }
}
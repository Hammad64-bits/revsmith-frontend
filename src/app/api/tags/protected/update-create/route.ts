import { NextRequest, NextResponse } from "next/server";
import { tagService } from "../../../../../server-side-logic/service/tag.service";

export async function POST(request: NextRequest) {
    const {tagName, subTags,agentId,id} = await request.json();
    const tag = await tagService.createOrUpdateTag(agentId, tagName, subTags,id);
    return NextResponse.json(tag);
}
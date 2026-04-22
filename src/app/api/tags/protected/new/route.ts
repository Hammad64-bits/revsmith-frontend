import { NextRequest, NextResponse } from "next/server";
import { fastApiRestApiService } from "@/server-side-logic/service/fast-api.rest-api.service";

export async function POST(request: NextRequest) {
    const {tag,description} = await request.json();
    const enrichedTag = await fastApiRestApiService.enrichTag(tag,description);
    return NextResponse.json(enrichedTag);
}
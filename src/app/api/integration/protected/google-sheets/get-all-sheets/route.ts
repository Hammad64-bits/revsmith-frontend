import { NextRequest, NextResponse } from "next/server";
import api from "@/app/api/axiosWrapper";

export async function POST(request: NextRequest) {
    const body = await request.json();
    const { agentId } = body;
    try {
        const response = await api.get(`tools/get-spreadsheet-names?agent_id=${agentId}`)
        return NextResponse.json(response.data)
    } catch (error:any) {
        console.error(JSON.stringify(error.response.data));
        return NextResponse.json({ error: "Failed to get spreadsheet names" }, { status: 500 });
    }
}
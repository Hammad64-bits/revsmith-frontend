import { NextRequest, NextResponse } from "next/server";
import api from "@/app/api/axiosWrapper";


export async function POST(request: NextRequest) {
    const body = await request.json();
    const { agentId } = body;
    
    try {
        console.log('Getting access token for agentId:', agentId);
        const response = await api.get(`tools/google-sheet/token?agent_id=${agentId}`);
        console.log('API response:', response.data);
        return NextResponse.json(response.data);
    } catch (error) {
        console.error('Error getting access token:', error);
        return NextResponse.json({ error: "Failed to get access token" }, { status: 500 });
    }
}
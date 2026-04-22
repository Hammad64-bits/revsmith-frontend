import { NextRequest, NextResponse } from "next/server";
import api from "@/app/api/axiosWrapper";

export async function POST(request: NextRequest) {
    const body = await request.json();
    const { agentId, spreadsheetId } = body;

    try {
        const response = await api.get(`tools/get-spreadsheet-sheet-names?agent_id=${agentId}&spreadsheet_id=${spreadsheetId}`)
        return NextResponse.json(response.data)
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: "Failed to get sheet names" }, { status: 500 });
    }
}
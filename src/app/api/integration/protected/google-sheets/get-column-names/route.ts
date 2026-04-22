import api from "@/app/api/axiosWrapper";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
    const body = await request.json();
    const { agentId, spreadsheetId, sheetName } = body;

    try {
        const response = await api.get(`tools/get-spreadsheet-header-row?agent_id=${agentId}&spreadsheet_id=${spreadsheetId}&sheet_name=${sheetName}`)
        return NextResponse.json(response.data)
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: "Failed to get column names" }, { status: 500 });
    }
}
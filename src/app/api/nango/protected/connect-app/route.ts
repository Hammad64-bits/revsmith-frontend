import { NextResponse } from "next/server";
import api from "../../../axiosWrapper";

export async function POST(request: Request) {
    const body = await request.json()
    console.log("body-------------",body)
    const nango = await api.post("/tools/connect-app", {
        app_name: body.app_name,
        agent_id: body.agent_id,
        organization_id: body.organization_id,
       
    })
    return NextResponse.json(nango.data)
}

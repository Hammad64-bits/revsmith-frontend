import { NextRequest,NextResponse } from "next/server";
import { userService } from "@/server-side-logic/service/user.service";

export async function POST(request: NextRequest) {
    const { userId, status, organizationId, changedBy } = await request.json();
    try {
        
        if ( !userId || !status || !organizationId || !changedBy ) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        await userService.changeUserStatus(userId, status, organizationId, changedBy);
        return NextResponse.json({ message: 'User status updated successfully' });

    } catch (error: any) {
        console.error("Error in update status API:", error);
        return NextResponse.json(
            { error: error.message || "Failed to update status" },
            { status: 500 }
        );
    }
}
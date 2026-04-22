// app/api/auth/messenger/connect/route.ts
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const agentId = request.nextUrl.searchParams.get("agentId");
  if (!agentId) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const redirectUri = process.env.FB_REDIRECT_URI!;
  const scopes = [
    "pages_show_list",
    "pages_manage_metadata",
    "pages_messaging",
    "pages_read_engagement",
    "business_management"
  ].join(",");

  const url = `https://www.facebook.com/v17.0/dialog/oauth?client_id=${process.env.FB_APP_ID}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${scopes}&auth_type=reauthenticate&state=${agentId}`;

  return NextResponse.redirect(url);
}

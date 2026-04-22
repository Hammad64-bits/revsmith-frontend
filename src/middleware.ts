import { updateSession } from "../supabase/middleware";
import { type NextRequest, NextResponse } from "next/server";


const API_KEY = process.env.INTERNAL_API_KEY;
const CRON_SECRET = process.env.CRON_SECRET;

export async function middleware(request: NextRequest) {
  const url = request.nextUrl.pathname;

  if ( url.includes("internal") ) {

    const apiKey = request.headers.get('api-key');

    // if (apiKey !== API_KEY) {
    //   return new NextResponse(JSON.stringify({ error: 'Unauthorized' }), {
    //     status: 401,
    //     headers: { 'Content-Type': 'application/json' }
    //   });
    // }

    return NextResponse.next();
  }

  else if ( url.startsWith("/api/cron") ) {
    console.log("cron middleware",url)
    const cronSecret = request.headers.get('Authorization');
    const token = cronSecret?.slice(7).trim();

    if (token !== CRON_SECRET) {
      return new NextResponse(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    console.log("cron middleware passed")
    return NextResponse.next();
  }


  console.log("updating session")
  const response = await updateSession(request);
  return response;

}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api(?:/[^/]+)*/public(?:/.*)?|Assets|shopify|api/inngest|sign-up|sign-in|widget|privacy|terms|shopify-agent|about-us|sentry-example-page|contact-us|forgot-password|invite-sign-up|pricing|robots.txt|sitemap.xml|llms.txt|Website/.*\\.(?:svg|png|jpg|jpeg|gif|ico|webp)).*)'
  ]
};


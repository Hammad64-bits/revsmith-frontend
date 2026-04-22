import { NextResponse, NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

function getInstagramAppOAuthUrl(state: string): string {
  const clientId = process.env.INSTA_APP_ID || '';
  const redirectUri = process.env.INSTA_REDIRECT_URI || '';
  

  const scopes = [
    'instagram_business_basic',
    'instagram_business_manage_messages'
  ].join(',');
  

  const url = new URL('https://api.instagram.com/oauth/authorize');
  url.searchParams.append('client_id', clientId);
  url.searchParams.append('redirect_uri', redirectUri);
  url.searchParams.append('scope', scopes);
  url.searchParams.append('response_type', 'code');
  url.searchParams.append('force_reauth', 'true');

  
  if (state) {
    url.searchParams.append('state', state);
  }
  
  return url.toString();
}

export async function GET(request: NextRequest) {
  try {
    let agentId = request.nextUrl.searchParams.get('agentId');

    if ( ! agentId) {      
      return NextResponse.json(
        { error: 'Agent ID is required' },
        { status: 400 }
      );
    }

    const oauthUrl = getInstagramAppOAuthUrl(agentId);
    return NextResponse.json({ url: oauthUrl });

  } catch (error) {
    console.error('Instagram OAuth URL generation failed:', error);
    return NextResponse.json(
      { error: 'Failed to generate a Instagram OAuth URL' },
      { status: 500 }
    );
  }
} 
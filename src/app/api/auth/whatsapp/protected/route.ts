import { NextResponse, NextRequest } from 'next/server';

// Mark this route as dynamic
export const dynamic = 'force-dynamic';

function getWhatsAppOAuthUrl(state: string): string {
  const clientId = process.env.META_APP_ID || '';
  const redirectUri = process.env.WHATSAPP_REDIRECT_URI || '';


  
  // Define required scopes for WhatsApp Business API
  const scopes = [
    'whatsapp_business_messaging',
    'whatsapp_business_management',
    'business_management',
    'email',
    'public_profile'
  ].join(',');
  
  // Construct the URL
  const url = new URL('https://www.facebook.com/v21.0/dialog/oauth');
  url.searchParams.append('client_id', clientId);
  url.searchParams.append('redirect_uri', redirectUri);
  url.searchParams.append('scope', scopes);
  url.searchParams.append('response_type', 'code');
  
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

    const oauthUrl = getWhatsAppOAuthUrl(agentId);
    console.log('OAuth URL -->', oauthUrl);
    return NextResponse.json({ url: oauthUrl });

  } catch (error) {
    console.error('WhatsApp OAuth URL generation failed:', error);
    return NextResponse.json(
      { error: 'Failed to generate aWhatsApp OAuth URL' },
      { status: 500 }
    );
  }
} 
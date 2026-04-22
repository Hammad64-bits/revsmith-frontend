import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '../../../../../../../supabase/server';
import { InstagramService } from '../../../../../../server-side-logic/service/instagram-rest.service';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get('code');
  const error = searchParams.get('error');
  const agentId = searchParams.get('state');
    
  if (error) {
    console.error('Instagram OAuth error:', error);
    return NextResponse.redirect(new URL('/dashboard/agents?error=intagram_auth_failed', request.url));
  }
  
  if (!code) {
    console.error('Instagram callback - no code provided');
    return NextResponse.redirect(new URL('/dashboard/agents?error=instagram_no_code', request.url));
  }

  try {
    
    const tokenResponse = await fetch('https://api.instagram.com/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: process.env.INSTA_APP_ID || '',
        client_secret: process.env.INSTA_APP_SECRET || '',
        grant_type: 'authorization_code',
        redirect_uri: process.env.INSTA_REDIRECT_URI || '',
        code,
      }),
    });

    const tokenData = await tokenResponse.json();
    
    if (! tokenData.access_token || ! agentId ) {
      return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?error=token_exchange`, request.url));
    }

    const accountInfoResult = await InstagramService.getInstagramAccountInfo({
      accessToken: tokenData.access_token
    });

    if ( ! accountInfoResult.success ) {
      return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?error=token_exchange`, request.url));
    }

    const webhookAccountId = accountInfoResult.data.id;

    const { data: businessAccountId } = await InstagramService.getInstagramBusinessAccount({
        accessToken: tokenData.access_token,
        instagramUserId: webhookAccountId
    });

    console.log('Instagram Business Account>', businessAccountId);
    
    const conflictData = await checkForExistingInstagramConnections(businessAccountId, agentId);
    
    if (conflictData.hasConflict) {
      const tempData = {
        tokenData: {
          ...tokenData,
          user_id: businessAccountId,
          username: accountInfoResult.data.username
        },
        accountInfo: accountInfoResult.data,
        newAgentId: agentId,
        conflictInfo: conflictData.conflicts,
        webhookAccountId
      };
      
      const encodedData = encodeURIComponent(JSON.stringify(tempData));
      return NextResponse.redirect(
        new URL(`/confirm-instagram-link?data=${encodedData}`, request.url)
      );
    }
    
    await processInstagramAccount(tokenData, accountInfoResult.data, businessAccountId, webhookAccountId, agentId);

    const redirectUrl = new URL(`/dashboard/agents/${agentId}/channels?success=true`, request.url);
    return NextResponse.redirect(redirectUrl);
  } catch (error) {
    console.error('Instagram callback error:', error);
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
}

/**
 * Checks if the Instagram account is already linked to a different agent
 */
async function checkForExistingInstagramConnections(businessAccountId: string, newAgentId: string) {
  const supabase = createAdminClient();
  const conflicts = [];
  let hasConflict = false;

  // Check if this Instagram business account is already linked to a different agent
  const { data: existingAccount, error } = await supabase
    .from('instagram_accounts')
    .select(`
      agent_id, 
      user_name
    `)
    .eq('instagram_user_id', businessAccountId)
    .single();

  if (error && error.code !== 'PGRST116') { // PGRST116 is "not found"
    console.error('Error checking existing Instagram connections:', error);
    return { hasConflict: false, conflicts: [] };
  }

  if (existingAccount && existingAccount.agent_id !== newAgentId) {
    hasConflict = true;
    conflicts.push({
      instagramUserId: businessAccountId,
      currentAgentId: existingAccount.agent_id,
      userName: existingAccount.user_name
    });
  }

  return { hasConflict, conflicts };
}

/**
 * Processes Instagram account and links it to the specified agent
 * This is the normal OAuth flow when no conflicts are detected
 */
async function processInstagramAccount(tokenData: any, accountInfo: any, businessAccountId: string, webhookAccountId: string, agentId: string) {
  if (accountInfo.account_type === 'BUSINESS' || accountInfo.account_type === 'CREATOR') {        
    await InstagramService.subscribeToWebhooks({
        accessToken: tokenData.access_token,
        instagramAccountId: webhookAccountId,
        subscribed_fields: ['messages']
    });
  }

  const {  data: { access_token: longLivedAccessToken } } = await InstagramService.getLongLivedAccessToken({
    clientSecret: process.env.INSTA_APP_SECRET as string,
    accessToken: tokenData.access_token
  });

  console.log('Long-lived access token->', longLivedAccessToken);

  tokenData.access_token = longLivedAccessToken;
  tokenData.user_id = businessAccountId;

  await storeInstagramAccount(agentId, tokenData);
}

async function storeInstagramAccount(agentId: string, tokenData: any) {
  try {
    const supabase = createAdminClient();
    
    const { data: agent, error: agentError } = await supabase
      .from('agents')
      .select('organization_id, user_id')
      .eq('id', agentId)
      .single();
    
    if (agentError || !agent) {
      console.error('Error finding agent:', agentError);
      throw new Error(`Agent not found: ${agentError?.message || 'Unknown error'}`);
    }
    
    const { error } = await supabase
      .from('instagram_accounts')
      .upsert({
        agent_id: agentId,
        user_id: agent.user_id,
        instagram_user_id: tokenData.user_id,
        access_token: tokenData.access_token,
        organization_id: agent.organization_id,
        user_name: tokenData.username
      });

    if (error) {
      console.error('Database error storing Instagram account:', error);
      throw new Error(`Error storing Instagram account: ${error.message}`);
    }
    
  } catch (error) {
    console.error('Error in storeInstagramAccount:', error);
    throw error;
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../../supabase/server';
import { InstagramService } from '@/server-side-logic/service/instagram-rest.service';

export const dynamic = 'force-dynamic';

interface InstagramBusinessAccountUpsertParams {
  agent_id: string;
  user_id: string;
  instagram_user_id: string;
  access_token: string;
  organization_id: string;
  user_name: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { newAgentId, tempData } = body;

    if (!newAgentId) {
      return NextResponse.json(
        { error: 'Agent ID is required' },
        { status: 400 }
      );
    }

    // If tempData is not provided in body, return error
    if (!tempData) {
      return NextResponse.json(
        { error: 'Temporary data is required' },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Verify user has access to the new agent
    const { data: agent, error: agentError } = await supabase
      .from('agents')
      .select('id')
      .eq('id', newAgentId)
      .eq('organization_id', session.user.user_metadata.organization_id)
      .single();

    if (agentError || !agent) {
      return NextResponse.json(
        { error: 'Agent not found or access denied' },
        { status: 403 }
      );
    }

    // Process the Instagram account with the stored token data
    const { tokenData, accountInfo, webhookAccountId } = tempData;
    
    await processInstagramAccountSwitch(tokenData, accountInfo, webhookAccountId, newAgentId, session);

    return NextResponse.json({ 
      success: true, 
      message: 'Instagram account successfully switched to new agent' 
    });

  } catch (error) {
    console.error('Instagram confirm link error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function processInstagramAccountSwitch(
  tokenData: any, 
  accountInfo: any, 
  webhookAccountId: string, 
  agentId: string, 
  session: any
) {
  // Subscribe to webhooks if it's a business or creator account
  if (accountInfo.account_type === 'BUSINESS' || accountInfo.account_type === 'CREATOR') {        
    await InstagramService.subscribeToWebhooks({
        accessToken: tokenData.access_token,
        instagramAccountId: webhookAccountId,
        subscribed_fields: ['messages']
    });
  }

  // Get long-lived access token
  const {  data: { access_token: longLivedAccessToken } } = await InstagramService.getLongLivedAccessToken({
    clientSecret: process.env.INSTA_APP_SECRET as string,
    accessToken: tokenData.access_token
  });

  // Update token data with long-lived token
  tokenData.access_token = longLivedAccessToken;

  // Upsert the Instagram account (this will switch it to the new agent)
  await upsertInstagramBusinessAccount({
    agent_id: agentId,
    user_id: session.user.id,
    instagram_user_id: tokenData.user_id,
    access_token: tokenData.access_token,
    organization_id: session.user.user_metadata.organization_id,
    user_name: accountInfo.username
  });
}

async function upsertInstagramBusinessAccount(instagramBusinessAccountParams: InstagramBusinessAccountUpsertParams) {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    throw new Error('No session found');
  }

  // First, delete any existing records with the same instagram_user_id
  // This ensures we transfer the account instead of duplicating it
  console.log('instagramBusinessAccountParams', instagramBusinessAccountParams);
  console.log('deleting previous record for insta user id:', instagramBusinessAccountParams.instagram_user_id);
  const { error: deleteError } = await supabase
    .from('instagram_accounts')
    .delete()
    .eq('instagram_user_id', instagramBusinessAccountParams.instagram_user_id);

  if (deleteError) {
    console.error('Error deleting existing Instagram account:', deleteError);
    // Don't throw here, as the record might not exist
  }

  // Then insert the new record
  console.log('inserting new record')
  const { error: insertError } = await supabase
    .from('instagram_accounts')
    .insert({
      agent_id: instagramBusinessAccountParams.agent_id,
      user_id: instagramBusinessAccountParams.user_id,
      instagram_user_id: instagramBusinessAccountParams.instagram_user_id,
      access_token: instagramBusinessAccountParams.access_token,
      organization_id: instagramBusinessAccountParams.organization_id,
      user_name: instagramBusinessAccountParams.user_name
    });

  if (insertError) {
    throw new Error(`Error storing Instagram account: ${insertError.message}`);
  }
} 
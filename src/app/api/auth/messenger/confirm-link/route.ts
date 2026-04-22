import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../../supabase/server';

export const dynamic = 'force-dynamic';

interface MessengerAccountUpsertParams {
  agent_id: string;
  user_id: string;
  messenger_page_id: string;
  access_token: string;
  organization_id: string;
  page_name: string;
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

    // Process the Messenger account with the stored token data
    const { tokenData, pageInfo } = tempData;
    
    await processMessengerAccountSwitch(tokenData, pageInfo, newAgentId, session);

    return NextResponse.json({ 
      success: true, 
      message: 'Messenger page successfully switched to new agent' 
    });

  } catch (error) {
    console.error('Messenger confirm link error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function processMessengerAccountSwitch(
  tokenData: any, 
  pageInfo: any, 
  agentId: string, 
  session: any
) {
  // Store Messenger account info in database
  console.log("Storing Messenger account data...");
  
  // Upsert the Messenger account (this will switch it to the new agent)
  await upsertMessengerAccount({
    agent_id: agentId,
    user_id: session.user.id,
    messenger_page_id: pageInfo.id,
    access_token: pageInfo.access_token,
    organization_id: session.user.user_metadata.organization_id,
    page_name: pageInfo.name
  });

  console.log("Messenger page successfully switched to agent:", agentId);
}

async function upsertMessengerAccount(messengerAccountParams: MessengerAccountUpsertParams) {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    throw new Error('No session found');
  }

  // First, mark any existing records with the same messenger_page_id as deleted
  // This ensures we transfer the page instead of duplicating it
  console.log('messengerAccountParams', messengerAccountParams);
  console.log('marking previous record as deleted for messenger page id:', messengerAccountParams.messenger_page_id);
  const { error: updateError } = await supabase
    .from('messenger_accounts')
    .update({ is_deleted: true })
    .eq('messenger_page_id', messengerAccountParams.messenger_page_id);

  if (updateError) {
    console.error('Error marking existing Messenger account as deleted:', updateError);
    // Don't throw here, as the record might not exist
  }

  // Then insert the new record
  console.log('inserting new record')
  const { error: insertError } = await supabase
    .from('messenger_accounts')
    .insert({
      agent_id: messengerAccountParams.agent_id,
      user_id: messengerAccountParams.user_id,
      messenger_page_id: messengerAccountParams.messenger_page_id,
      access_token: messengerAccountParams.access_token,
      organization_id: messengerAccountParams.organization_id,
      page_name: messengerAccountParams.page_name,
      is_deleted: false
    });

  if (insertError) {
    throw new Error(`Error storing Messenger account: ${insertError.message}`);
  }
} 
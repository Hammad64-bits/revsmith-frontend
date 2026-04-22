import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../../supabase/server';
import { getBusinesses, getWhatsAppAccounts, getPhoneNumbers } from '../../../../../lib/whatsapp';
import { WhatsAppService } from '@/server-side-logic/service/whatsapp-rest.service';

export const dynamic = 'force-dynamic';

interface WhatsappBusinessAccountUpsertParams {
  agentId: string;
  businessId: string;
  businessName: string;
  waBusinessAccountId: string;
  phoneNumberId: string;
  displayPhoneNumber: string;
  accessToken: string;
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

    // Process the WhatsApp accounts with the stored token data
    const { tokenData, businesses } = tempData;
    
    await processWhatsAppAccountsSwitch(businesses, tokenData.access_token, newAgentId);

    return NextResponse.json({ 
      success: true, 
      message: 'WhatsApp accounts successfully switched to new agent' 
    });

  } catch (error) {
    console.error('WhatsApp confirm link error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function processWhatsAppAccountsSwitch(businesses: any[], accessToken: string, agentId: string) {
  for (const business of businesses) {
    const waAccounts = await getWhatsAppAccounts(business.id, accessToken);
    
    if (waAccounts.length === 0) continue;
    
    for (const waAccountId of waAccounts) {
      const phoneNumbers = await getPhoneNumbers(waAccountId, accessToken);
      
      for (const phone of phoneNumbers) {
        await Promise.all([
          upsertWhatsappBusinessAccount({
            agentId,
            businessId: business.id,
            businessName: business.name,
            waBusinessAccountId: waAccountId,
            phoneNumberId: phone.id,
            displayPhoneNumber: phone.display_phone_number,
            accessToken: accessToken,
          }),
          WhatsAppService.subscribeAppToWhatsapp({
            accessToken: accessToken,
            whatsappBusinessAccountId: waAccountId,
          })
        ]);
      }
    }
  }
}

async function upsertWhatsappBusinessAccount(whatsappBusinessAccountParams: WhatsappBusinessAccountUpsertParams) {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    throw new Error('No session found');
  }

  // First, delete any existing records with the same wa_business_account_id
  // This ensures we transfer the account instead of duplicating it
  const { error: deleteError } = await supabase
    .from('whatsapp_business_accounts')
    .delete()
    .eq('wa_business_account_id', whatsappBusinessAccountParams.waBusinessAccountId)
    .eq('is_deleted', false);

  if (deleteError) {
    console.error('Error deleting existing WhatsApp account:', deleteError);
    // Don't throw here, as the record might not exist
  }

  // Then insert the new record
  const { error: insertError } = await supabase
    .from('whatsapp_business_accounts')
    .insert({
      agent_id: whatsappBusinessAccountParams.agentId,
      business_id: whatsappBusinessAccountParams.businessId,
      business_name: whatsappBusinessAccountParams.businessName,
      wa_business_account_id: whatsappBusinessAccountParams.waBusinessAccountId,
      phone_number_id: whatsappBusinessAccountParams.phoneNumberId,
      display_phone_number: whatsappBusinessAccountParams.displayPhoneNumber,
      access_token: whatsappBusinessAccountParams.accessToken,
      user_id: session?.user.id,
      organization_id: session?.user.user_metadata.organization_id,
      is_deleted: false
    });

  if (insertError) {
    throw new Error(`Error storing WhatsApp account: ${insertError.message}`);
  }
} 
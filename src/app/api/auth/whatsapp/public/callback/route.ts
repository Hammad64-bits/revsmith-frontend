import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../../../supabase/server';
import { getBusinesses, getWhatsAppAccounts, getPhoneNumbers } from '../../../../../../lib/whatsapp';
import { WhatsAppService } from '@/server-side-logic/service/whatsapp-rest.service';

interface WhatsappBusinessAccountUpsertParams {
  agentId: string;
  businessId: string;
  businessName: string;
  waBusinessAccountId: string;
  phoneNumberId: string;
  displayPhoneNumber: string;
  accessToken: string;
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  const code = searchParams.get('code');
  const error = searchParams.get('error');
  const agentId = searchParams.get('state');
  
  if (error) {
    return NextResponse.redirect(new URL('/dashboard/whatsapp?error=auth_failed', request.url));
  }
  
  if (!code) {
    return NextResponse.redirect(new URL('/dashboard/whatsapp?error=no_code', request.url));
  }

  try {
    if ( !process.env.META_APP_ID || !process.env.META_APP_SECRET || ! process.env.WHATSAPP_REDIRECT_URI ) {
      return NextResponse.redirect(new URL('/dashboard/agents?error=missing_env_vars', request.url));
    }

  
    const tokenResponse = await WhatsAppService.fetchWhatsappAccessToken({
      clientId: process.env.META_APP_ID,
      clientSecret: process.env.META_APP_SECRET,
      redirectUri: process.env.WHATSAPP_REDIRECT_URI,
      code,
    });
    
    console.log("tokenResponse", tokenResponse);
    if (!tokenResponse.success) {
      return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?error=token_exchange`, request.url));
    }

    const tokenData = tokenResponse.data;

    if (!agentId) {
      return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?error=agent_not_found`, request.url));
    }
    
    try {
      const businesses = await getBusinesses(tokenData.access_token);
      console.log("found businesses", businesses);
      if (businesses.length === 0) {
        return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?error=no_businesses_found`, request.url));
      }
      
      // Check for conflicts before proceeding
      // This detects if any WhatsApp business accounts are already linked to different agents
      const conflictData = await checkForExistingConnections(businesses, tokenData.access_token, agentId);
      console.log("conflictData", conflictData);
      if (conflictData.hasConflict) {
        // Conflict detected: Pause OAuth flow and redirect to confirmation page
        // Token data is temporarily passed via URL parameter (securely encoded)
        // User will be asked if they want to switch the account to this new agent
        const tempData = {
          tokenData,
          businesses,
          newAgentId: agentId,
          conflictInfo: conflictData.conflicts
        };
        
        const encodedData = encodeURIComponent(JSON.stringify(tempData));
        return NextResponse.redirect(
          new URL(`/confirm-whatsapp-link?data=${encodedData}`, request.url)
        );
      }
      
      // No conflicts detected, proceed with normal OAuth flow
      await processWhatsAppAccounts(businesses, tokenData.access_token, agentId, request);

      return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?success=true`, request.url));
      
    } catch (apiError) {
      console.error('Error fetching WhatsApp account data:', apiError);
      return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?error=api_error`, request.url));
    }
    
  } catch (error) {
    console.error('WhatsApp callback error:', error);
    return NextResponse.redirect(new URL('/dashboard/agents?error=server_error', request.url));
  }
} 


/**
 * Checks if any WhatsApp business accounts from the OAuth response 
 * are already linked to different agents in the database
 */
async function checkForExistingConnections(businesses: any[], accessToken: string, newAgentId: string) {
  const supabase = await createClient();
  const conflicts = [];
  let hasConflict = false;

  for (const business of businesses) {
    const waAccounts = await getWhatsAppAccounts(business.id, accessToken);
    
    if (waAccounts.length === 0) continue;
    
    for (const waAccountId of waAccounts) {
      // Check if this WhatsApp business account is already linked to a different agent
      const { data: existingAccount, error } = await supabase
        .from('whatsapp_business_accounts')
        .select(`
          agent_id, 
          business_name, 
          display_phone_number,
          agents!inner(name)
        `)
        .eq('wa_business_account_id', waAccountId)
        .eq('is_deleted', false)
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 is "not found"
        console.error('Error checking existing connections:', error);
        continue;
      }

      if (existingAccount && existingAccount.agent_id !== newAgentId) {
        hasConflict = true;
        conflicts.push({
          waBusinessAccountId: waAccountId,
          businessName: business.name,
          currentAgentId: existingAccount.agent_id,
          currentAgentName: (existingAccount.agents as any)?.name || 'Unknown Agent',
          displayPhoneNumber: existingAccount.display_phone_number
        });
      }
    }
  }

  return { hasConflict, conflicts };
}

/**
 * Processes WhatsApp business accounts and links them to the specified agent
 * This is the normal OAuth flow when no conflicts are detected
 */
async function processWhatsAppAccounts(businesses: any[], accessToken: string, agentId: string, request: NextRequest) {
  for (const business of businesses) {
    const waAccounts = await getWhatsAppAccounts(business.id, accessToken);
    console.log(`waAccounts ${business.id}`, waAccounts);
    // if (waAccounts.length === 0) {
    //   return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?error=partial_access_whatsapp_account`, request.url));
    // };
    
    for (const waAccountId of waAccounts) {
      const phoneNumbers = await getPhoneNumbers(waAccountId, accessToken);
      console.log("phoneNumbers", phoneNumbers);
      for (const phone of phoneNumbers) {
        console.log("Upserting whatsapp business account");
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

async function upsertWhatsappBusinessAccount( whatsappBusinessAccountParams: WhatsappBusinessAccountUpsertParams ) {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if ( !session ) {
    throw new Error('No session found');
  }

  const { error: insertError } = await supabase
  .from('whatsapp_business_accounts')
  .upsert({
    agent_id: whatsappBusinessAccountParams.agentId,
    business_id: whatsappBusinessAccountParams.businessId,
    business_name: whatsappBusinessAccountParams.businessName,
    wa_business_account_id: whatsappBusinessAccountParams.waBusinessAccountId,
    phone_number_id: whatsappBusinessAccountParams.phoneNumberId,
    display_phone_number: whatsappBusinessAccountParams.displayPhoneNumber,
    access_token: whatsappBusinessAccountParams.accessToken,
    user_id: session?.user.id,
    organization_id: session?.user.user_metadata.organization_id
  });

  if (insertError) {
    throw new Error('Error storing WhatsApp account:', insertError);
  }
}
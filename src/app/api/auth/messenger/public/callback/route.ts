// app/api/webhook/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from '../../../../../../../supabase/server';

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);

    console.log("Search Params:", searchParams);
    const code = searchParams.get("code");
    const agentId = searchParams.get("state");
    
    if (!code) {
        return new NextResponse("Missing authorization code", { status: 400 });
    }
    if (!agentId) {
        return new NextResponse("Missing agent ID", { status: 400 });
    }
    
    try {
        // 1. Exchange code for User Access Token
        const tokenRes = await fetch(
            `https://graph.facebook.com/v17.0/oauth/access_token?client_id=${process.env.FB_APP_ID}&redirect_uri=${encodeURIComponent(process.env.FB_REDIRECT_URI!)}&client_secret=${process.env.FB_APP_SECRET}&code=${code}`
        );
        const tokenData = await tokenRes.json();
        
        if (tokenData.error) {
            console.error("Token Error:", tokenData.error);
            return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?error=token_exchange`, req.url));
        }

        console.log("Token Data:", JSON.stringify(tokenData, null, 2));
        
        const userAccessToken = tokenData.access_token;
        console.log("User Access Token:", userAccessToken);
        
        // 2. Get user info and verify permissions
        const userRes = await fetch(
            `https://graph.facebook.com/v17.0/me?access_token=${userAccessToken}&fields=id,name,permissions`
        );

        const maal = await fetch(
            `https://graph.facebook.com/v23.0/me/accounts?access_token=${userAccessToken}`
        )
        const maalData = await maal.json();
        console.log("Maal Data:", JSON.stringify(maalData, null, 2));
        const userToken = maalData.data[0].access_token;
        const userData = await userRes.json();
        const userId = userData.id;
        const pageId = maalData.data[0].id;
        const pageToken = maalData.data[0].access_token;
        const pageName = maalData.data[0].name;
        
        if (userData.error) {
            console.error("User Data Error:", userData.error);
            return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?error=user_data`, req.url));
        }

        // const res = await fetch(`https://graph.facebook.com/v23.0/${userId}/accounts?access_token=${userToken}`);
        // const resData = await res.json();

       



        
        
        // console.log("User Data:", JSON.stringify(userData, null, 2));
        
        // console.log("User Data:", JSON.stringify(userData, null, 2));
        const requiredPermissions = [
            "pages_show_list",
            "pages_manage_metadata",
            "pages_messaging",
            "pages_read_engagement",
            "business_management"
        ];
        // const grantedPermissions = userData.permissions.data.map((p: any) => p.permission);
        // const missingPermissions = requiredPermissions.filter(p => !grantedPermissions.includes(p));
        
        // if (missingPermissions.length > 0) {
        //     console.error("Missing permissions:", missingPermissions);
        //     return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?error=missing_permissions`, req.url));
        // }
        
        // // 3. Get businesses with user access token
        // const businessRes = await fetch(
        //     `https://graph.facebook.com/v17.0/me/businesses?access_token=${userAccessToken}`
        // );
        // const businessData = await businessRes.json();
        
        // if (businessData.error) {
        //     console.error("Business Error:", businessData.error);
        //     return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?error=business_data`, req.url));
        // }
        
        // if (!businessData.data || businessData.data.length === 0) {
        //     return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?error=no_businesses`, req.url));
        // }
        
        // // Check if user has multiple businesses - for now we only allow single business connection
        // if (businessData.data.length > 1) {
        //     return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?error=multiple_businesses_not_allowed`, req.url));
        // }
        
        // console.log("Businesses Data:", JSON.stringify(businessData, null, 2));
        
        // // 4. Try multiple approaches to get pages
        // let allPages: any[] = [];
        
        // // Approach 1: Try owned_pages
        // for (const business of businessData.data) {
        //     try {
        //         const pagesRes = await fetch(
        //             `https://graph.facebook.com/v17.0/${business.id}/owned_pages?access_token=${userAccessToken}`
        //         );
                
        //         const pagesData = await pagesRes.json();
        //         console.log("Pages Data:", JSON.stringify(pagesData, null, 2));


        //         if (!pagesData.error && pagesData.data && pagesData.data.length > 0) {
        //             console.log(`Found ${pagesData.data.length} pages via owned_pages for business ${business.id}`);
        //             allPages = [...allPages, ...pagesData.data];
        //         }
        //     } catch (error) {
        //         console.error(`Error getting owned_pages for business ${business.id}:`, error);
        //     }
        // }
        
        // // Approach 2: Try client_pages if no pages found
        // if (allPages.length === 0) {
        //     for (const business of businessData.data) {
        //         try {
        //             const pagesRes = await fetch(
        //                 `https://graph.facebook.com/v17.0/${business.id}/client_pages?access_token=${userAccessToken}`
        //             );
        //             const pagesData = await pagesRes.json();
                    
        //             if (!pagesData.error && pagesData.data && pagesData.data.length > 0) {
        //                 console.log(`Found ${pagesData.data.length} pages via client_pages for business ${business.id}`);
        //                 allPages = [...allPages, ...pagesData.data];
        //             }
        //         } catch (error) {
        //             console.error(`Error getting client_pages for business ${business.id}:`, error);
        //         }
        //     }
        // }
        
        // // Approach 3: Try me/accounts as fallback
        // if (allPages.length === 0) {
        //     console.log("No pages found via business endpoints, trying me/accounts");
        //     const accountsRes = await fetch(
        //         `https://graph.facebook.com/v17.0/me/accounts?access_token=${userAccessToken}`
        //     );
        //     const accountsData = await accountsRes.json();
            
        //     if (!accountsData.error && accountsData.data && accountsData.data.length > 0) {
        //         console.log(`Found ${accountsData.data.length} pages via me/accounts`);
        //         allPages = [...allPages, ...accountsData.data];
        //         console.log("Accounts Data:", JSON.stringify(accountsData, null, 2));
        //     }
        // }
        
        // if (allPages.length === 0) {
        //     return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?error=no_pages`, req.url));
        // }
        
        // // Check if user has multiple pages - for now we only allow single page connection
        // if (allPages.length > 1) {
        //     return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?error=multiple_pages_not_allowed`, req.url));
        // }
        
        // console.log("All Pages:", JSON.stringify(allPages, null, 2));
        
        // // 5. Get page-specific access token (single page only)
        // const page = allPages[0];
        // let pageWithToken;
        
        // // If we already have the access token (from me/accounts), use it
        // if (page.access_token) {
        //     pageWithToken = {
        //         id: page.id,
        //         name: page.name,
        //         category: page.category,
        //         access_token: page.access_token
        //     };
        // } else {
        //     // Otherwise, fetch it
        //     const pageTokenRes = await fetch(
        //         `https://graph.facebook.com/v17.0/${page.id}?fields=access_token&access_token=${userAccessToken}`
        //     );
        //     const pageTokenData = await pageTokenRes.json();
            
        //     if (pageTokenData.error) {
        //         console.error("Page Token Error:", pageTokenData.error);
        //         return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?error=page_token`, req.url));
        //     }
            
        //     pageWithToken = {
        //         id: page.id,
        //         name: page.name,
        //         category: page.category,
        //         access_token: pageTokenData.access_token
        //     };
        // }
        
        // 6. Exchange page access token for long-lived token
        const longPageTokenRes = await fetch(
            `https://graph.facebook.com/v17.0/oauth/access_token?grant_type=fb_exchange_token&client_id=${process.env.FB_APP_ID}&client_secret=${process.env.FB_APP_SECRET}&fb_exchange_token=${pageToken}`
        );
        const longPageTokenData = await longPageTokenRes.json();
        
        if (longPageTokenData.error) {
            console.error("Long Page Token Error:", longPageTokenData.error);
            return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?error=long_page_token`, req.url));
        }
        
        const longPageAccessToken = longPageTokenData.access_token;
        console.log("Long-lived Page Access Token:", longPageAccessToken);
        
        // 7. Subscribe to webhook events
        const subscribeRes = await fetch(
            `https://graph.facebook.com/v17.0/${pageId}/subscribed_apps?access_token=${longPageAccessToken}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    subscribed_fields: 'messages,message_reads,message_deliveries'
                })
            }
        );
        
        const subscribeData = await subscribeRes.json();
        console.log("Webhook subscription result:", subscribeData);
        
        if (subscribeData.error) {
            console.error("Webhook subscription error:", subscribeData.error);
            // Continue with connection even if subscription fails
        } else {
            console.log("Successfully subscribed to webhook events");
        }
        
        // 8. Check for conflicts before proceeding
        const conflictData = await checkForExistingMessengerConnections(pageId, agentId);
        console.log("conflictData", conflictData);
        
        if (conflictData.hasConflict) {
            // Conflict detected: Pause OAuth flow and redirect to confirmation page
            const tempData = {
                tokenData: {
                    access_token: longPageAccessToken,
                    user_id: userData.id,
                    username: userData.name
                },
                pageInfo: {
                    id: pageId,
                    name: pageName,
                    access_token: longPageAccessToken

                },
                newAgentId: agentId,
                conflictInfo: conflictData.conflicts
            };
            
            const encodedData = encodeURIComponent(JSON.stringify(tempData));
            return NextResponse.redirect(
                new URL(`/confirm-messenger-link?data=${encodedData}`, req.url)
            );
        }
        
        // No conflicts detected, proceed with normal OAuth flow
        await processMessengerAccount(longPageAccessToken, userData, {
            id: pageId,
            name: pageName,
            access_token: longPageAccessToken
        }, agentId);
        
        // Redirect to success page
        return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?success=messenger_connected`, req.url));
        
    } catch (error) {
        console.error("OAuth Flow Error:", error);
        return NextResponse.redirect(new URL(`/dashboard/agents/${agentId}/channels?error=oauth_flow`, req.url));
    }
}

/**
 * Checks if the Messenger page is already linked to a different agent
 */
async function checkForExistingMessengerConnections(pageId: string, newAgentId: string) {
  const supabase = createAdminClient();
  const conflicts = [];
  let hasConflict = false;
  
  // Check if this Messenger page is already linked to a different agent
  const { data: existingAccount, error } = await supabase
    .from('messenger_accounts')
    .select('agent_id, page_name')
    .eq('messenger_page_id', pageId)
    .eq('is_deleted', false)
    .single();
    
  if (error && error.code !== 'PGRST116') { // PGRST116 is "not found"
    console.error('Error checking existing Messenger connections:', error);
    return { hasConflict: false, conflicts: [] };
  }
  
  if (existingAccount && existingAccount.agent_id !== newAgentId) {
    hasConflict = true;
    
    // Get the agent name separately since there's no foreign key relationship
    const { data: agentData } = await supabase
      .from('agents')
      .select('name')
      .eq('id', existingAccount.agent_id)
      .single();
      
    conflicts.push({
      messengerPageId: pageId,
      currentAgentId: existingAccount.agent_id,
      currentAgentName: agentData?.name || 'Unknown Agent',
      pageName: existingAccount.page_name
    });
  }
  
  return { hasConflict, conflicts };
}


/**
 * Processes Messenger account and links it to the specified agent
 * This is the normal OAuth flow when no conflicts are detected
 */
async function processMessengerAccount(longLivedPageAccessToken: string, userData: any, pageWithToken: any, agentId: string) {
    // Store Messenger account info in database
    console.log("Storing Messenger account data...");
    await storeMessengerAccount(agentId, {
        messengerUserId: userData.id,
        accessToken: longLivedPageAccessToken,
        userName: userData.name,
        page: pageWithToken,
        pageId: pageWithToken.id,
        pageName: pageWithToken.name
    });
    console.log("Long-lived Page Access Token:", longLivedPageAccessToken);
    console.log("Page with Token:", JSON.stringify(pageWithToken, null, 2));
}

async function storeMessengerAccount(agentId: string, accountData: any) {
    try {
        const supabase = createAdminClient();
        
        // Get agent info to retrieve user_id and organization_id
        const { data: agent, error: agentError } = await supabase
            .from('agents')
            .select('organization_id, user_id')
            .eq('id', agentId)
            .single();
        
        if (agentError || !agent) {
            console.error('Error finding agent:', agentError);
            throw new Error(`Agent not found: ${agentError?.message || 'Unknown error'}`);
        }
        
        // Store the page access token (not user access token)
        const { error } = await supabase
            .from('messenger_accounts')
            .upsert({
                agent_id: agentId,
                messenger_page_id: accountData.pageId,
                access_token: accountData.accessToken, // This is now the page access token
                page_name: accountData.pageName,
                user_id: agent.user_id,
                organization_id: agent.organization_id,
                is_deleted: false
            });
            
        if (error) {
            console.error('Database error storing Messenger account:', error);
            throw new Error(`Error storing Messenger account: ${error.message}`);
        }
        
        console.log('✅ Messenger account stored successfully');
        
    } catch (error) {
        console.error('Error in storeMessengerAccount:', error);
        throw error;
    }
}
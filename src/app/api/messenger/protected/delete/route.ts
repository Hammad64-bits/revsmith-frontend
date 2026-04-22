// app/api/messenger/protected/delete/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "../../../../../../supabase/server";
import { MessengerRestService } from "@/server-side-logic/service/messenger-rest.service";

export async function DELETE(req: NextRequest) {
  try {
    const { accessToken, messengerAccountId } = await req.json();
    const supabase = createAdminClient();

    const deauthorized = await MessengerRestService.unsubscribeAppFromPage({ accessToken, pageId: messengerAccountId });
    
    if ( ! deauthorized.success ) {
      console.log("Warning: Failed to deauthorize app from page, continuing with disconnection");
    }
    
    const { error: deleteError } = await supabase
      .from('messenger_accounts')
      .update({
        is_deleted: true
      })
      .eq('messenger_page_id', messengerAccountId);
    
    if (deleteError) {
      console.error('Error updating messenger account:', deleteError);
      return NextResponse.json({ 
        error: "Failed to disconnect account from database" 
      }, { status: 500 });
    }
    
    return NextResponse.json({ 
      success: true,
      message: "Messenger page disconnected successfully"
    });

  } catch (error) {

    return NextResponse.json({ 
      error: "Internal server error" 
    }, { status: 500 });
  }
  
}

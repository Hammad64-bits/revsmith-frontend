import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../../../supabase/server';
import { InstagramService } from '@/server-side-logic/service/instagram-rest.service';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { agentId } = await request.json();

    if (!agentId) {
      return NextResponse.json({ error: 'Agent ID is required' }, { status: 400 });
    }

    const { data: instagramAccount, error } = await supabase
      .from('instagram_accounts')
      .select('*')
      .eq('agent_id', agentId)
      .eq('user_id', session.user.id)
      .single();

    if (error || !instagramAccount) {
      return NextResponse.json({ error: 'Instagram account not found' }, { status: 404 });
    }

    const subscribeResult = await InstagramService.subscribeToWebhooks({
      accessToken: instagramAccount.access_token,
      instagramAccountId: instagramAccount.instagram_user_id,
      subscribed_fields: ['messages']
    });

    if (subscribeResult.success) {
      return NextResponse.json({ success: true, data: subscribeResult.data });
    } else {
      return NextResponse.json({ success: false, error: subscribeResult.error }, { status: 500 });
    }

  } catch (error) {
    console.error('Error subscribing Instagram account:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
} 
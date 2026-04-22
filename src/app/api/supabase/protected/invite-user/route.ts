import { NextResponse } from 'next/server';
import { createClient } from '../../../../../../supabase/server';
import { headers } from 'next/headers';
import { randomUUID } from 'crypto';
import { organizationService } from "../../../../../../supabase/supabase-helper";

export async function POST(request: Request) {
  try {
    // 1. Get authorization header
    const headersList = headers();
    const authorization = headersList.get('authorization');
    
    if (!authorization || !authorization.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // 2. Verify the token and get user
    const authToken = authorization.replace('Bearer ', '');
    const supabase = await createClient();
    
    const { data: { user }, error: authError } = await supabase.auth.getUser(authToken);
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // 3. Parse request body
    const body = await request.json();
    const { email, organization_id } = body;
    
    if (!email || !organization_id) {
      return NextResponse.json(
        { error: 'Email and organization_id are required' }, 
        { status: 400 }
      );
    }
    
    // 4. Verify the user has permission to invite to this organization
    const { data: memberships } = await supabase
      .from("organization_members")
      .select("role")
      .eq("user_id", user.id)
      .eq("organization_id", organization_id)
      .single();
      
    if (!memberships || !['owner', 'admin'].includes(memberships.role)) {
      return NextResponse.json(
        { error: 'You do not have permission to invite users to this organization' }, 
        { status: 403 }
      );
    }
    
    // 5. Create invitation
    const inviteToken = randomUUID();
    const { error: inviteError } = await supabase
      .from('invitations')
      .insert({
        email,
        role: 'member', // Default role for API-invited users
        organization_id,
        token: inviteToken,
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days
      });
      
    if (inviteError) {
      return NextResponse.json(
        { error: 'Failed to create invitation' }, 
        { status: 500 }
      );
    }
    
    // 6. Send invitation email (implement email sending logic here)
    // For now, just return success with the token
    
    return NextResponse.json({
      success: true,
      message: `Invitation sent to ${email}`,
      invitation_token: inviteToken
    });
    
  } catch (error) {
    console.error('Error inviting user:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Example of how to get the organization ID
async function getOrganizationId(userId: string) {
  try {
    const { id: organizationId } = await organizationService.getCurrentOrganizationByUserId(userId);
    return organizationId;
  } catch (error) {
    console.error('Error getting organization:', error);
    return null;
  }
}


async function inviteUser(email: string, organizationId: string) {
  try {
    const response = await fetch(`${process.env.FASTAPI_URL}/supabase/invite-user`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
      },
      body: JSON.stringify({
        email,
        organization_id: organizationId
      })
    });

    if (response.ok) {
      const data = await response.json();
      return data;
    } else {
      console.error('Error inviting user:', response.statusText);
      return null;
    }
  } catch (error) {
    console.error('Error inviting user:', error);
    return null;
  }
} 
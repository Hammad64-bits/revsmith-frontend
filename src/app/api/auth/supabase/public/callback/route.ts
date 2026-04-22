import { NextResponse } from 'next/server'
// The client you created from the Server-Side Auth instructions
import { createClient } from '../../../../../../../supabase/server'
import { organizationService } from '../../../../../../../supabase/supabase-helper'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  // if "next" is in param, use it as the redirect URL
  const next = searchParams.get('next') ?? '/'

  if (code) {
    const supabase = await createClient()

    const { error, data } = await supabase.auth.exchangeCodeForSession(code)
    if (!error && data?.user) {
      try {
        // Check if the user already exists in the public schema
        const { data: existingUser } = await supabase
          .from('users')
          .select('id,organization_id')
          .eq('user_id', data.user.id)
          .single()
       if (existingUser?.organization_id) {
        await supabase.auth.updateUser({
          data: {
            organization_id: existingUser.organization_id
          }
        })
       }
        // If user doesn't exist in public schema, create them
        if (!existingUser) {
          const {organizationId}=await organizationService.createUserWithOrganization(data.user)
          await supabase.auth.updateUser({
            data: {
              organization_id: organizationId,
              role: 'owner'
            }
          })
          console.log('Created user in public schema after OAuth login')
        }
      } catch (err) {
        console.error('Error setting up user after OAuth:', err)
      }
      
      const { data: userData } = await supabase
        .from('users')
        .select('role')
        .eq('id', data.user.id)
        .single();

      const userRole = userData?.role || data.user.user_metadata?.role;

      let redirectPath = next;
      if (next === '/' || next === '/dashboard/agents') {
        if (userRole !== 'owner' && userRole !== 'admin') {
          redirectPath = '/dashboard/consolidated-inbox';
        } else {
          redirectPath = '/dashboard/agents';
        }
      }
      
      const forwardedHost = request.headers.get('x-forwarded-host') 
      const isLocalEnv = process.env.NODE_ENV === 'development'
      
      let redirectUrl: string
      if (isLocalEnv) {
        redirectUrl = `${origin}${redirectPath}`
      } else if (forwardedHost) {
        redirectUrl = `https://${forwardedHost}${redirectPath}`
      } else {
        redirectUrl = `${origin}${redirectPath}`
      }
      
      console.log('Redirecting to:', redirectUrl)
      return NextResponse.redirect(redirectUrl)
    }
  }

  return NextResponse.redirect(`${origin}/auth/auth-code-error`)
}
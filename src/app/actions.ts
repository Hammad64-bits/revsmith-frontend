"use server";

import { encodedRedirect } from "@/utils/utils";
import { redirect } from "next/navigation";
import { createClient } from "../../supabase/server";
import { organizationService } from "../../supabase/supabase-helper";

export const completeInviteSignupAction = async (formData: FormData) => {
  try {
    const password = formData.get("password")?.toString();
    const fullName = formData.get("full_name")?.toString() || '';
    const accessToken = formData.get("access_token")?.toString();
    const refreshToken = formData.get("refresh_token")?.toString();
    
    if (!password || !accessToken) {
      return { 
        success: false, 
        message: "Password and access token are required" 
      };
    }
    
    const apiKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    

    const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/user`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'apikey': apiKey || '',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        password,
        data: {
          full_name: fullName
        }
      })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to update user information');
    }
    
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) {
      throw new Error('Failed to retrieve user information');
    }
    
    await organizationService.createUserWithOrganization(user);
    
    // Establish the session using the access token and refresh token
    if (refreshToken) {
      const { error: sessionError } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken
      });
      
      if (sessionError) {
        console.error('Error setting session:', sessionError);
        // Continue without throwing error - user info is still updated
      } else {
        console.log('Session established successfully');
      }
    }
    
    // Redirect to dashboard since user is now logged in
    redirect("/dashboard/agents");
  } catch (error) {
    // Check if this is a Next.js redirect (not a real error)
    if (error && typeof error === 'object' && 'digest' in error && 
        typeof (error as any).digest === 'string' && 
        (error as any).digest.startsWith('NEXT_REDIRECT')) {
      // This is expected behavior for redirects, re-throw it
      throw error;
    }
    
    console.error('Error in completeInviteSignupAction:', error);
    return { 
      success: false, 
      message: (error as Error).message || 'An unexpected error occurred' 
    };
  }
};

export const signUpAction = async (formData: FormData) => {
  const email = formData.get("email")?.toString();
  const password = formData.get("password")?.toString();
  const confirmPassword = formData.get("confirmPassword")?.toString();
  const fullName = formData.get("full_name")?.toString() || '';
  const supabase = await createClient();
 

  if (!email || !password || !confirmPassword) {
    return encodedRedirect(
      "error",
      "/sign-up",
      "Email, password and confirm password are required",
    );
  }

  if (password !== confirmPassword) {
    return encodedRedirect(
      "error",
      "/sign-up",
      "Passwords do not match",
    );
  }

  const { data: { user }, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        role: 'owner',
        email: email,
      },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/api/auth/supabase/public/confirm?next=${encodeURIComponent('/dashboard/agents')}`
    },
  });

  if (error) {
    return encodedRedirect("error", "/sign-up", error.message);
  }

  return encodedRedirect(
    "success",
    "/sign-in",
    `Thanks for signing up! Please check your email for a verification link sent to ${email}.`,
  );
};

// Add this to src/app/actions.ts
export async function inviteUserAction(formData: FormData) {
  try {
    
    const email = formData.get("email")?.toString();
    const role = formData.get("role")?.toString();
    
    
    if (!email || !role) {
      return { success: false, message: "Email and role are required" };
    }
    
    // Get user from Supabase
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const { data: { session } } = await supabase.auth.getSession();
    const data = await supabase.auth.getUser();
    
    if (!user) {
      return { success: false, message: "Not authenticated" };
    }

    // Get organization ID using the helper
    let organizationId;
    try {
      const organization = await organizationService.getCurrentOrganizationByUserId(user.id);
      organizationId = organization.id;
    } catch (error) {
      return { success: false, message: "Could not determine organization" };
    }
    
    // Make the request to the external API
    const response = await fetch(`${process.env.NEXT_PUBLIC_FAST_URL}/supabase/invite-user`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session?.access_token}`,
        'x-api-key': process.env.FAST_API_KEY || ''
      },
      body: JSON.stringify({
        email,
        
        organization_id: organizationId,
        role: role
      })
    });
    
    const result = await response.json();
    
    if (!response.ok) {
      return { 
        success: false, 
        message: result.detail || "Failed to send invitation" 
      };
      
    }
    
    return { 
      success: true, 
      message: `Invitation sent to ${email}` 

    };
  } catch (error) {
    console.error("Error in inviteUserAction:", error);
    return { 
      success: false, 
      message: (error as Error).message || "An unexpected error occurred" 
    };
  }
}

// Update this function to use the redirect pattern
export async function inviteUserFormAction(formData: FormData) {
  const result = await inviteUserAction(formData);
  
  // Get the current URL to redirect back to the same page
  const email = formData.get("email")?.toString() || "";
  
  if (result.success) {
    return encodedRedirect(
      "success",
      "/dashboard/user-management/users",
      `Invitation sent to ${email}`
    );
  } else {
    return encodedRedirect(
      "error",
      "/dashboard/user-management/users",
      result.message
    );
  }
}

export const signInAction = async (formData: FormData) => {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const supabase = await createClient();

  const { error, data } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return encodedRedirect("error", "/sign-in", error.message);
  }

  const { data: userData } = await supabase
    .from('users')
    .select('role')
    .eq('id', data.user.id)
    .single();

  const userRole = userData?.role || data.user.user_metadata?.role;

  if (userRole !== 'owner' && userRole !== 'admin') {
    return redirect("/dashboard/consolidated-inbox");
  } else {
    return redirect("/dashboard/agents");
  }
};

export const forgotPasswordAction = async (formData: FormData) => {
  const email = formData.get("email")?.toString();
  const supabase = await createClient();
  const callbackUrl = formData.get("callbackUrl")?.toString();

  if (!email) {
    return encodedRedirect("error", "/forgot-password", "Email is required");
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email, {});

  if (error) {
    return encodedRedirect(
      "error",
      "/forgot-password",
      "Could not reset password",
    );
  }

  if (callbackUrl) {
    return redirect(callbackUrl);
  }

  return encodedRedirect(
    "success",
    "/forgot-password",
    "Check your email for a link to reset your password.",
  );
};

export const resetPasswordAction = async (formData: FormData) => {
  const supabase = await createClient();

  const password = formData.get("password") as string;
  const confirmPassword = formData.get("confirmPassword") as string;

  if (!password || !confirmPassword) {
    encodedRedirect(
      "error",
      "/protected/reset-password",
      "Password and confirm password are required",
    );
  }

  if (password !== confirmPassword) {
    encodedRedirect(
      "error",
      "/dashboard/reset-password",
      "Passwords do not match",
    );
  }

  const { error } = await supabase.auth.updateUser({
    password: password,
  });

  if (error) {
    encodedRedirect(
      "error",
      "/dashboard/reset-password",
      "Password update failed",
    );
  }

  encodedRedirect("success", "/protected/reset-password", "Password updated");
};

export const signOutAction = async () => {
  const supabase = await createClient();
  await supabase.auth.signOut();
  return redirect("/sign-in");
};

export const checkUserSubscription = async (userId: string) => {
  const supabase = await createClient();

  const { data: subscription, error } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'active')
    .single();

  if (error) {
    return false;
  }

  return !!subscription;
};

export const resendConfirmationAction = async (formData: FormData) => {
  const email = formData.get("email")?.toString();

  if (!email) {
    return {
      success: false,
      message: "Email is required"
    };
  }

  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL}/api/auth/supabase/public/resend`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        message: result.error || "Failed to resend confirmation email"
      };
    }

    return {
      success: true,
      message: "Verification email sent successfully! Please check your inbox."
    };
  } catch (error) {
    console.error('Error in resendConfirmationAction:', error);
    return {
      success: false,
      message: "An unexpected error occurred. Please try again."
    };
  }
};

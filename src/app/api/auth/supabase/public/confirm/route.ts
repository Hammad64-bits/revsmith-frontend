import { NextResponse } from "next/server";
import { createClient } from "../../../../../../../supabase/server";
import { organizationService } from "../../../../../../../supabase/supabase-helper";

export async function GET(request: Request) {
  const supabase = await createClient();
  const { searchParams, origin } = new URL(request.url);

  const next = searchParams.get("next") ?? "/dashboard/agents";
  const token_hash = searchParams.get("token_hash") as any;
  const type = searchParams.get("type") as any;

  if (!token_hash || !type) {
    return NextResponse.redirect(`${origin}/auth/auth-code-error`);
  }

  const { error, data } = await supabase.auth.verifyOtp({
    type,
    token_hash,
  });

  if (error) {
    return NextResponse.redirect(`${origin}/auth/auth-code-error`);
  }

  if (!error && data?.user) {
    try {
      const { data: existingUser } = await supabase
        .from("users")
        .select("id,organization_id")
        .eq("user_id", data.user.id)
        .single();

      if (existingUser?.organization_id) {
        await supabase.auth.updateUser({
          data: {
            organization_id: existingUser.organization_id,
          },
        });
      }

      if (!existingUser) {
        const { organizationId } =
          await organizationService.createUserWithOrganization(data.user);

        await supabase.auth.updateUser({
          data: {
            organization_id: organizationId,
            role: "owner",
          },
        });
        
    const { data: sessionData, error: refreshError } = await supabase.auth.refreshSession();
      
    if (refreshError) {
      console.error("Error refreshing session:", refreshError);
    } else {
    }
    
      }
    } catch (err) {
      console.error("Error setting up user after OAuth:", err);
    }
    const {data:finalUser}=await supabase.auth.getUser();

    const { data: userData } = await supabase
      .from("users")
      .select("role")
      .eq("id", data.user.id)
      .single();

    const userRole = userData?.role || data.user.user_metadata?.role;

    let redirectPath = next;
    if (next === "/" || next === "/dashboard/agents") {
      if (userRole !== "owner" && userRole !== "admin") {
        redirectPath = "/dashboard/consolidated-inbox";
      } else {
        redirectPath = "/dashboard/agents";
      }
    }

    const forwardedHost = request.headers.get("x-forwarded-host");
    const isLocalEnv = process.env.NODE_ENV === "development";

    let redirectUrl: string;
    if (isLocalEnv) {
      redirectUrl = `${origin}${redirectPath}`;
    } else if (forwardedHost) {
      redirectUrl = `https://${forwardedHost}${redirectPath}`;
    } else {
      redirectUrl = `${origin}${redirectPath}`;
    }

    return NextResponse.redirect(redirectUrl);
  }
}

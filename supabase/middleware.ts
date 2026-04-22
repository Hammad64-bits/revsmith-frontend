import { createClient } from "./server";
import { type NextRequest, NextResponse } from "next/server";

export const updateSession = async (request: NextRequest) => {
  try {
    let response = NextResponse.next({
      request: {
        headers: request.headers,
      },
    });

    const supabase = await createClient();  
      

    const { error, data } = await supabase.auth.getUser();

    if (request.nextUrl.pathname.startsWith("/api") && error) {
      return NextResponse.redirect(new URL("/sign-in", request.url));
    }

    else if (request.nextUrl.pathname === "/" ) {
      return NextResponse.next();
    }

    else if (error) {
      return NextResponse.redirect(new URL("/sign-in", request.url));
    }


    if (data?.user && request.nextUrl.pathname.startsWith("/dashboard")) {
      const { data: userData } = await supabase
        .from('users')
        .select('role')
        .eq('id', data.user.id)
        .single();

      const userRole = userData?.role || data.user.user_metadata?.role;

      const protectedRoutes = [
        '/dashboard/agents',
        '/dashboard/user-management',
        '/dashboard/subscription'
      ];

     
      const isProtectedRoute = protectedRoutes.some(route => 
        request.nextUrl.pathname.startsWith(route)
      );

      if (isProtectedRoute && !['owner','admin'].includes(userRole)) {
        return NextResponse.redirect(new URL("/dashboard/consolidated-inbox", request.url));
      }
    }

    return response;    
  } catch (e) {
    return NextResponse.next({
      request: {
        headers: request.headers,
      },
    });
  }
};

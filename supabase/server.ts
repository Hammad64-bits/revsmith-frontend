import { cookies } from "next/headers";
import { createClientServer } from "./client-server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export const createClient = () => {
  const cookieStore = cookies();
  return createClientServer(cookieStore);
};


export const createAdminClient = () => {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
};

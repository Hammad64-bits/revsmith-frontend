"use client";

import { createContext, useContext, useEffect, useState, useRef } from "react";
import { createClient } from "../../../supabase/client";
import { Session } from "@supabase/supabase-js";

type UserContextType = {
  user: any | null;
  loading: boolean;
  session: Session | null;
  organizationId: string | null;
  setOrganizationId: (organizationId: string | null) => void;
  supabase: any | null;
};

const UserContext = createContext<UserContextType>({
  user: null,
  session: null,
  organizationId: null,
  setOrganizationId: () => {},
  loading: true,
  supabase: null,
});


export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [supabase, setSupabase] = useState<any | null>(null);
  const prevUserRef = useRef<any | null>(null);

  useEffect(() => {
    const sb = createClient();
    setSupabase(sb);

    sb.auth.getUser().then(({ data, error }) => {
      if (error) console.error("[UserProvider] getUser error:", error);
      const userData = data.user;
      setUser(userData);
      
      // Extract organizationId from user metadata
      if (userData?.user_metadata?.organization_id) {
        setOrganizationId(userData.user_metadata.organization_id);
      } else {
        setOrganizationId(null);
      }
      
      setLoading(false);
    });

    sb.auth.getSession().then(({ data, error }) => {
      if (error) console.error("[UserProvider] getSession error:", error);
      const sessionData = data.session;
      setSession(sessionData);
      
      // Extract organizationId from session user metadata if available
      if (sessionData?.user?.user_metadata?.organization_id) {
        setOrganizationId(sessionData.user.user_metadata.organization_id);
      }
    });

    const { data: listener } = sb.auth.onAuthStateChange((event, session) => {
      console.log("[UserProvider] onAuthStateChange:", event, { hasSession: !!session, userId: session?.user?.id });
      
      const sessionUser = session?.user ?? null;
      
      // Only update if user actually changed
      if (prevUserRef.current?.id !== sessionUser?.id) {
        console.log("[UserProvider] User changed, updating state");
        setUser(sessionUser);
        setSession(session);
        prevUserRef.current = sessionUser;
        
        // Extract organizationId from session user metadata
        if (sessionUser?.user_metadata?.organization_id) {
          setOrganizationId(sessionUser.user_metadata.organization_id);
        } else {
          setOrganizationId(null);
        }
      } else {
        console.log("[UserProvider] User unchanged, skipping state update");
      }
    });

    return () => {
      listener?.subscription.unsubscribe();
    };
  }, []);

  return (
    <UserContext.Provider value={{ user, loading, session, organizationId, setOrganizationId, supabase }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  return useContext(UserContext);
}
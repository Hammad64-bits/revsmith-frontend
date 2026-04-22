
"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { createClient } from "../../../supabase/client";

type OrganizationContextType = {
  users: any | null;
  organizationId: string | null;
};

const OrganizationContext = createContext<OrganizationContextType>({
  users: null,
  organizationId: null,
});

export function OrganizationProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<any | null>(null);
  const [organizationId, setOrganizationId] = useState<string | null>(null);

  useEffect(() => {
    const sb = createClient();

    sb.rpc('get_users_by_org_id').then(({ data, error }) => {
      if (error) console.error("[OrganizationProvider] getUsers error:", error);
      setUsers(data);
    });
  }, []);

  return (
    <OrganizationContext.Provider value={{ users, organizationId }}>
      {children}
    </OrganizationContext.Provider>
  );
}

export function useOrganization() {
  return useContext(OrganizationContext);
}
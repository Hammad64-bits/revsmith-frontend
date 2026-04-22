
//Fetch tickets
export const fetchTicketsCalls = async (
  page: number,
  pageSize: number,
  filters: any,
  userRole?: string,
  user?: any
) => {
  const res = await fetch(
    `/api/inbox/private?page=${page}&pageSize=${pageSize}&orgId=${user.user_metadata.organization_id}&userId=${user?.id}&userRole=${userRole}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(filters),
    }
  )
    .then((res) => res.json())
    .catch((err) => {
      console.error("Error fetching tickets:", err);
      return {
        data: [],
        totalCount: 0,
      };
    });

  return res;
};

export const searchTicketsCalls = async (
  page: number,
  pageSize: number,
  filters: any,
  userRole?: string,
  user?: any
) => {
  const res = await fetch(
    `/api/inbox/search?page=${page}&pageSize=${pageSize}&orgId=${user.user_metadata.organization_id}&userId=${user?.id}&userRole=${userRole}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(filters),
    }
  )
    .then((res) => res.json())
    .catch((err) => {
      console.error("Error searching tickets:", err);
      return {
        data: [],
        totalCount: 0,
      };
    });

  return res;
};

export const ConversationWithDetailsCall = async (
  supabase: any,
  conversationId: string
) => {
  const { data, error } = await supabase
    .from("conversations")
    .select(
      `
        *,
        customer:customer_id(
          whatsapp_phone_number,
          name
        ),
        latest_message:conversation_details!conversation_id(
          message,
          sender_type,
          created_at
        ),
        assigned_user:handed_off_to(
          id,
          full_name,
          user_id
        )
      `
    )
    .eq("id", conversationId)
    .order("created_at", {
      foreignTable: "conversation_details",
      ascending: false,
    })
    .limit(1, { foreignTable: "conversation_details" })
    .single();

  return { data, error };
};

export const ConversationByAgentCall = async (
  supabase: any,
  conversationId: string,
  organizationId: string,
  agentId?: string
) => {
  let query = supabase
    .from("conversations")
    .select("agent_id, organization_id, status, handed_off_to")
    .eq("id", conversationId)
    .eq("organization_id", organizationId);

  if (agentId) {
    query = query.eq("agent_id", agentId);
  }

  const { data, error } = await query.single();

  return { data, error };
};

export const SpecificConversationCall = async (
  supabase: any,
  conversationId: string,
  organizationId: string,
  agentId?: string,
  consolidatedMode?: boolean
) => {
  let query = supabase
    .from("conversations")
    .select(
      `
        *,
        customer:customer_id(
          whatsapp_phone_number,
          name
        ),
        latest_message:conversation_details!conversation_id(
          message,
          sender_type,
          created_at
        ),
        sentiment,
        conversation_tags:conversation_tags!conversation_id(
          id,
          tag_name,
          subtags
        ),
        assigned_user:handed_off_to(
          id,
          full_name,
          user_id
        )
      `
    )
    .eq("id", conversationId)
    .eq("organization_id", organizationId);

  if (!consolidatedMode && agentId) {
    query = query.eq("agent_id", agentId);
  }

  const { data, error } = await query
    .order("created_at", {
      foreignTable: "conversation_details",
      ascending: false,
    })
    .limit(1, { foreignTable: "conversation_details" })
    .single();

  return { data, error };
};

export const fetchAssignableUsersCall = async (organizationId: string) => {
  try {
    const res = await fetch('/api/users/protected/assignable-users', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ organizationId }),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({ error: 'Failed to fetch assignable users' }));
      throw new Error(errorData.error || 'Failed to fetch assignable users');
    }

    const data = await res.json();
    return data;
  } catch (err: any) {
    console.error("Error fetching assignable users:", err);
    throw err;
  }
};

export const AssignUserCall = async (
  conversationId: string, 
  userId: string, 
  actionExecutorUserId: string
) => {
    const res = await fetch('/api/conversation/protected/tranfer-conversation', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ 
        conversationId, 
        toUserId: userId,
        actionExecutorUserId
      }),
    });

    const data = await res.json().catch((err) => {
      console.error("Error parsing response:", err);
      return {
        error: "Failed to transfer conversation",
      };
    });

    // Check HTTP response status
    if (!res.ok) {
      return {
        error: data.error || `Failed to transfer conversation (${res.status})`,
      };
    }

    // Check if response has error property
    if (data.error) {
      return {
        error: data.error,
      };
    }

    return data;
};

"use client";

import { useUser } from "@/app/context/UserContext";
import { useState, useEffect, useCallback } from "react";
import {
  PRICING_TABLE_IDS,
  DEFAULT_PRICING_TABLE_ID,
} from "@/utils/pricing-tables";
import { toast } from "sonner";

interface Agent {
  id: string;
  name: string;
  description: string;
  created_at: string;
  user_id: string;
  conversation_count_total: number;
  conversation_open_count: number;
  human_open_conversations: number;
  has_whatsapp: boolean;
  has_instagram: boolean;
  has_messenger?: boolean;
  integrations: string[];
  is_active: boolean;
  human_handoff: boolean;
  ui_config: any;
}

function useDashboard() {
  const { user, supabase } = useUser();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [canCreateAgent, setCanCreateAgent] = useState(true);
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [modalPricingTableId, setModalPricingTableId] = useState<string | null>(
    null
  );
  const [pricingTableId, setPricingTableId] = useState<string>(
    DEFAULT_PRICING_TABLE_ID
  );
  const [switchStates, setSwitchStates] = useState<{ [key: string]: boolean }>(
    {}
  );
  const [loadingSwitches, setLoadingSwitches] = useState<{
    [key: string]: { active?: boolean; handoff?: boolean };
  }>({});
  const [refreshAgents, setRefreshAgents] = useState(false);

  useEffect(() => {
    if (!supabase || !user) {
      return;
    }
    fetchAgents();
    checkAccess();
  }, [user, refreshAgents]);

  const openPricingModal = useCallback((pricingTableId: string) => {
    setModalPricingTableId(pricingTableId);
    setShowPricingModal(true);
  }, []);

  const handleCreateAgentClick = useCallback(
    (e: React.MouseEvent) => {
      if (!canCreateAgent) {
        e.preventDefault();
        openPricingModal(pricingTableId);
      }
    },
    [canCreateAgent, pricingTableId, openPricingModal]
  );

  const handleSwitchToggle = useCallback(
    async (agentId: string, isActive: boolean) => {
      setLoadingSwitches((prev) => ({
        ...prev,
        [agentId]: {
          ...prev[agentId],
          active: true,
        },
      }));

      try {
        const response = await fetch("/api/agent/protected/active-toggle", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ agentId, isActive }),
        });

        if (!response.ok) {
          throw new Error("Failed to toggle agent status");
        }

        setSwitchStates((prev) => ({
          ...prev,
          [agentId]: isActive,
        }));

        setAgents((prev) =>
          prev.map((agent) =>
            agent.id === agentId ? { ...agent, is_active: isActive } : agent
          )
        );

        toast.success(
          `Agent ${isActive ? "activated" : "deactivated"} successfully`
        );
      } catch (error) {
        console.error("Error toggling agent status:", error);
        toast.error("Failed to toggle agent status");
      } finally {
        setLoadingSwitches((prev) => ({
          ...prev,
          [agentId]: {
            ...prev[agentId],
            active: false,
          },
        }));
      }
    },
    [loadingSwitches]
  );

  const handleHandoverToggle = useCallback(
    async (agentId: string, isHandover: boolean) => {
      if (loadingSwitches[agentId]?.handoff) {
        return;
      }

      setLoadingSwitches((prev) => ({
        ...prev,
        [agentId]: {
          ...prev[agentId],
          handoff: true,
        },
      }));

      try {
        const response = await fetch("/api/agent/protected/human-handoff", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ agentId, isHandover }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || "Failed to toggle agent status");
        }

        setSwitchStates((prev) => ({
          ...prev,
          [agentId]: isHandover,
        }));

        setAgents((prev) =>
          prev.map((agent) =>
            agent.id === agentId
              ? { ...agent, human_handoff: isHandover }
              : agent
          )
        );

        toast.success(
          `Agent ${isHandover ? "enabled" : "disabled"} human handoff successfully`
        );
      } catch (error) {
        console.error("Error toggling agent status:", error);
        toast.error(
          `Failed to toggle agent status: ${error instanceof Error ? error.message : "Unknown error"}`
        );

        setAgents((prev) =>
          prev.map((agent) =>
            agent.id === agentId
              ? { ...agent, human_handoff: !isHandover }
              : agent
          )
        );
      } finally {
        setLoadingSwitches((prev) => ({
          ...prev,
          [agentId]: {
            ...prev[agentId],
            handoff: false,
          },
        }));
      }
    },
    [loadingSwitches]
  );

 // replace your entire fetchAgents with this version
const fetchAgents = async () => {
    try {
      const [subscriptionRes, summaryRes] = await Promise.all([
        supabase
          .from("subscription_organization")
          .select("organization_id")
          .eq("organization_id", user.user_metadata.organization_id)
          .maybeSingle(),
        supabase
          .from("agent_summary")
          .select(
            "id, name, description, created_at, user_id,conversation_count_total,conversation_open_count,has_whatsapp,human_open_conversations,has_instagram,integrations"
          )
          .eq("organization_id", user.user_metadata.organization_id),
      ]);
  
      if (subscriptionRes.error)
        console.error("[AgentsPage] subscription error:", subscriptionRes.error);
      setPricingTableId(
        subscriptionRes.data ? PRICING_TABLE_IDS.agents : DEFAULT_PRICING_TABLE_ID
      );
  
      if (summaryRes.error) throw summaryRes.error;
      const summaries = summaryRes.data ?? [];
      const ids = summaries.map((s: any) => s.id);
  
      let byId = new Map<string, any>();
      let configById = new Map<string, any>();
  
      if (ids.length) {
        const { data: agentsRows, error: agentsError } = await supabase
          .from("agents")
          .select("id, is_active, human_handoff")
          .in("id", ids);
        if (agentsError) {
          console.error("agent query failed", agentsError);
          throw agentsError;
        }
  
        const { data: agentConfigs, error: agentConfigsError } = await supabase
          .from("widget_details")
          .select("agent_id, ui_config")
          .in("agent_id", ids);
        if (agentConfigsError) {
          console.error("agent config query failed", agentConfigsError);
          throw agentConfigsError;
        }
  
        byId = new Map((agentsRows ?? []).map((a: any) => [a.id, a]));
        configById = new Map(
          (agentConfigs ?? []).map((a: any) => [a.agent_id, a.ui_config])
        );
      }
  
      const data = summaries.map((summary: any) => {
        const agentData = byId.get(summary.id);
        return {
          ...summary,
          is_active: agentData?.is_active ?? false,
          human_handoff: agentData?.human_handoff ?? false,
          ui_config: configById.get(summary.id) ?? null,
        };
      });
  
      setAgents(
        data.sort((a: any, b: any) => {
          if (a.is_active !== b.is_active) return b.is_active ? 1 : -1;
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        })
      );
    } catch (error) {
      console.error("[AgentsPage] fetchAgents error:", error);
      toast.error("Failed to load agents");
    } finally {
      setIsLoading(false);
    }
  };

  async function checkAccess() {
    // Use the same utility as SubscriptionCheck
    const { getFeatureAccess } = await import("@/utils/featureAccess");
    const access = await getFeatureAccess(user.user_metadata.organization_id);
    setCanCreateAgent(access?.canCreateAgent ?? false);
  }

  return {
    agents,
    isLoading,
    canCreateAgent,
    showPricingModal,
    modalPricingTableId,
    pricingTableId,
    switchStates,
    loadingSwitches,
    refreshAgents,
    handleCreateAgentClick,
    handleSwitchToggle,
    handleHandoverToggle,
    checkAccess,
  };
}

export default useDashboard;

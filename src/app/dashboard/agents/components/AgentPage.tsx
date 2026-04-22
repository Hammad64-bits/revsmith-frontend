"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Link from "next/link";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { SubscriptionCheck } from "@/utils/subscription-check";
import Script from "next/script";
import { PRICING_TABLE_IDS, STRIPE_PUBLISHABLE_KEY, DEFAULT_PRICING_TABLE_ID } from "@/utils/pricing-tables";
import { Suspense } from "react";
import AgentCard from "@/components/AgentCard";
import Loader from "@/components/styling/Loader";
import { motion } from "framer-motion";
import { useUser } from "@/app/context/UserContext";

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
}

export default function AgentsPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <AgentsPageContent />
    </Suspense>
  )
}


function AgentsPageContent() {
  const { user, supabase } = useUser();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [canCreateAgent, setCanCreateAgent] = useState(true);
  const [showPricingModal, setShowPricingModal] = useState(false);
  const [modalPricingTableId, setModalPricingTableId] = useState<string | null>(null);
  const [pricingTableId, setPricingTableId] = useState<string>(DEFAULT_PRICING_TABLE_ID);
  const [switchStates, setSwitchStates] = useState<{ [key: string]: boolean }>({});
  const [loadingSwitches, setLoadingSwitches] = useState<{ [key: string]: { active?: boolean, handoff?: boolean } }>({});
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

  const handleCreateAgentClick = useCallback((e: React.MouseEvent) => {
    if (!canCreateAgent) {
      e.preventDefault();
      openPricingModal(pricingTableId);
    }
  }, [canCreateAgent, pricingTableId, openPricingModal]);

  const handleSwitchToggle = useCallback(async (agentId: string, isActive: boolean) => {
    setLoadingSwitches(prev => ({ 
      ...prev, 
      [agentId]: { 
        ...prev[agentId], 
        active: true 
      } 
    }));

    try {
      const response = await fetch('/api/agent/protected/active-toggle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ agentId, isActive }),
      });

      if (!response.ok) {
        throw new Error('Failed to toggle agent status');
      }

      setSwitchStates(prev => ({
        ...prev,
        [agentId]: isActive
      }));

      setAgents(prev => prev.map(agent =>
        agent.id === agentId
          ? { ...agent, is_active: isActive }
          : agent
      ));

      toast.success(`Agent ${isActive ? 'activated' : 'deactivated'} successfully`);
    } catch (error) {
      console.error('Error toggling agent status:', error);
      toast.error('Failed to toggle agent status');
    } finally {
      setLoadingSwitches(prev => ({ 
        ...prev, 
        [agentId]: { 
          ...prev[agentId], 
          active: false 
        } 
      }));
    }
  }, [loadingSwitches]);

  const handleHandoverToggle = useCallback(async (agentId: string, isHandover: boolean) => {
    if (loadingSwitches[agentId]?.handoff) {
      return;
    }

    setLoadingSwitches(prev => ({ 
      ...prev, 
      [agentId]: { 
        ...prev[agentId], 
        handoff: true 
      } 
    }));

    try {
      const response = await fetch('/api/agent/protected/human-handoff', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ agentId, isHandover }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to toggle agent status');
      }

      setSwitchStates(prev => ({
        ...prev,
        [agentId]: isHandover
      }));

      setAgents(prev => prev.map(agent =>
        agent.id === agentId
          ? { ...agent, human_handoff: isHandover }
          : agent
      ));

      toast.success(`Agent ${isHandover ? 'enabled' : 'disabled'} human handoff successfully`);
    } catch (error) {
      console.error('Error toggling agent status:', error);
      toast.error(`Failed to toggle agent status: ${error instanceof Error ? error.message : 'Unknown error'}`);
      
      setAgents(prev => prev.map(agent =>
        agent.id === agentId
          ? { ...agent, human_handoff: !isHandover }
          : agent
      ));
    } finally {
      setLoadingSwitches(prev => ({ 
        ...prev, 
        [agentId]: { 
          ...prev[agentId], 
          handoff: false 
        } 
      }));
    }
  }, [loadingSwitches]);

  if(user === null){
    return (
      <Loader title="Loading your agents" subtitle="Please wait while we fetch your data..." />
    );
  }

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
          .select("id, name, description, created_at, user_id,conversation_count_total,conversation_open_count,has_whatsapp,human_open_conversations,has_instagram,integrations")
          .eq("organization_id", user.user_metadata.organization_id),
      ]);

      if (subscriptionRes.error) console.error("[AgentsPage] subscription error:", subscriptionRes.error);
      setPricingTableId(subscriptionRes.data ? PRICING_TABLE_IDS.agents : DEFAULT_PRICING_TABLE_ID);

      if (summaryRes.error) throw summaryRes.error;
      const summaries = summaryRes.data ?? [];

      const ids = summaries.map((s: any) => s.id);

      let agentsData: Array<{ id: string; is_active: boolean; human_handoff: boolean }> = [];
      if (ids.length) {
        const { data, error } = await supabase
          .from("agents")
          .select("id, is_active, human_handoff")
          .in("id", ids);
        if (error) { console.error('agent query failed', error)
          throw error};
        agentsData = data ?? [];
      }

      const data = summaries.map((summary: Agent) => {
        const agentData = agentsData.find((a) => a.id === summary.id);
        return {
          ...summary,
          is_active: agentData?.is_active ?? false,
          human_handoff: agentData?.human_handoff ?? false,
        };
      });

      setAgents(
        data.sort((a: Agent, b: Agent) => {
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

  if (isLoading) {
    return (
      <Loader title="Loading your agents" subtitle="Please wait while we fetch your data..." />
    );
  }

  return (
    <>
      <Script
        src="https://js.stripe.com/v3/pricing-table.js"
        strategy="afterInteractive"
      />
      <SubscriptionCheck
        requiredFeature={{ name: "agents" }}
        organizationId={user.user_metadata.organization_id || "mock-org-id"}
      >
        <div className="flex-1 overflow-auto" style={{ height: agents.length === 0 ? "calc(100vh - 100px)" : "auto" }}>

          <div className="max-w-5xl mx-auto space-y-6 p-6" style={{ height: agents.length === 0 ? "calc(100vh - 100px)" : "auto" }}>

            <div className="flex items-center justify-between">

              <div>
                {agents.length > 0 && (<>
                  <h1 className="text-2xl font-semibold tracking-tight">Agents</h1>
                  <p className="text-muted-foreground">
                    Manage your AI agents
                  </p>
                </>)} 
              </div>
              {agents.length > 0 && (<Link href={canCreateAgent ? "/dashboard/agents/chatbot-builder" : "#"} onClick={handleCreateAgentClick}>
                <Button className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  {
                    'Create Agent'
                  }
                </Button>
              </Link>)}
            </div>

            {showPricingModal && modalPricingTableId && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                <div
                  className="bg-white rounded-lg shadow-lg w-full max-w-5xl max-h-[90vh] flex flex-col relative overflow-y-auto p-0"
                >
                  <button
                    className="absolute top-2 right-2 text-gray-500 hover:text-gray-700 z-10 text-2xl"
                    onClick={() => setShowPricingModal(false)}
                    aria-label="Close"
                  >
                    &times;
                  </button>
                  <div className="w-full p-4">
                    <stripe-pricing-table
                      pricing-table-id={modalPricingTableId}
                      publishable-key={STRIPE_PUBLISHABLE_KEY}
                      client-reference-id={user.user_metadata.organization_id}
                      customer-email={user.user_metadata.email || undefined}
                    />
                  </div>
                </div>
              </div>
            )}

            <div className={`grid gap-4 grid-cols-1 md:grid-cols-2  ${agents.length === 0 ? 'lg:grid-cols-1' : 'lg:grid-cols-3'}`}>

              {agents.length === 0 ? (
                <Card className="w-full border-none shadow-none">
                  <CardContent className="py-8 mt-8 flex justify-center items-center">
                    <div className="flex flex-col gap-2">
                      <h3 className="text-2xl font-bold">No Agents Found</h3>
                      <p className="text-muted-foreground">Create your first agent to get started</p>
                      <Link href={canCreateAgent ? "/dashboard/agents/chatbot-builder" : "#"} onClick={handleCreateAgentClick}>
                        <Button className="flex items-center gap-2">
                          <Plus className="h-4 w-4" />
                          {
                            agents.length > 0 ? 'Create Agent' : 'Create your first Agent'
                          }
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                agents.map((agent, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className="flex justify-center"
                  >
                  <AgentCard key={index} agent={agent} handleSwitchToggle={handleSwitchToggle} handleHandoverToggle={handleHandoverToggle} loadingSwitches={loadingSwitches} refreshAgents={refreshAgents} setRefreshAgents={setRefreshAgents} />
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>
      </SubscriptionCheck>
    </>
  );
}
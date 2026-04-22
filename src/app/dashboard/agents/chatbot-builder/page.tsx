"use client";

import { useState, useEffect } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import { SubscriptionCheck } from "@/utils/subscription-check";
import { MessageSquare, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "../../../../../supabase/client";
import { useRouter } from "next/navigation";
import AgentPersonalityCreation from "@/components/AgentPersonalityCreation";

interface KnowledgeBase {
  id: string;
  name: string;
  created_at: string;
  file_size?: number;
  file_type?: string;
}

export default function ChatbotBuilder() {
  const [selectedAgentId, setSelectedAgentId] = useState<string>("");
  const [selectedKnowledgeBaseId, setSelectedKnowledgeBaseId] =
    useState<string>("");
  // const [currentStep, setCurrentStep] = useState<BuilderStep>("agent");
  const [organizationId, setOrganizationId] = useState<string>("");

  // Add state for agent form
  const [agentState, setAgentState] = useState<{
    success: boolean;
    agent: {
      id: string;
      name: string;
      mainPrompt: string;
      knowledgeBaseId?: string;
    } | null;
  } | null>(null);

  const [knowledgeBasesData, setKnowledgeBasesData] = useState<KnowledgeBase[]>(
    []
  );
  const [refetchSourcesFromPage, setRefetchSourcesFromPage] =
    useState<boolean>(false);

  // Add a state to track if we're on the client
  const [isClient, setIsClient] = useState(false);

  // Set isClient to true when component mounts
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Get organization ID on component mount
  useEffect(() => {
    const fetchOrganizationId = async () => {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          const { data: userData } = await supabase
            .from("users")
            .select("organization_id")
            .eq("id", user.id)
            .single();
          if (userData?.organization_id) {
            setOrganizationId(userData.organization_id);
            localStorage.setItem("organizationId", userData.organization_id);
          }
        }
      } catch (error) {
        console.error("Error fetching organization ID:", error);
      }
    };
    fetchOrganizationId();
  }, []);

  useEffect(() => {
    if (selectedAgentId !== null) {
      return;
    }
    const fetchAgentKnowledgeBases = async () => {
      const supabase = createClient();
      const { data: knowledgeBasesData, error: kbError } = await supabase
        .from("knowledge_bases")
        .select(`id, name, created_at`)
        .eq("agent_id", selectedAgentId);

      if (kbError) throw kbError;
      setKnowledgeBasesData(knowledgeBasesData);
      if (kbError) throw kbError;
    };
    fetchAgentKnowledgeBases();
  }, [refetchSourcesFromPage]);

  // Handler for agent creation

  const handleAgentCreated = (agentId: string) => {
    setSelectedAgentId(agentId);
  };

  const handleAgentStateChange = (newState: typeof agentState) => {
    setAgentState(newState);
  };

  const router = useRouter();

  // Modify the navigation to use router only on client side
  const handleNavigation = (path: string) => {
    if (isClient) {
      router.push(path);
    }
  };

  return (
    <SubscriptionCheck bypassCheck={true}>
      {/* <DashboardNavbar /> */}

      <DashboardLayout>
        <div className="max-w-6xl mx-auto space-y-6 p-6">
          <div className="flex items-center justify-between">
            <div className="container mx-auto flex flex-col gap-8">
              {/* Header Section */}
              <header className="flex justify-between items-center w-full">
                <div className="flex flex-col ">
                  <h1 className="text-3xl font-bold">Chatbot Builder</h1>
                  <p className="text-muted-foreground">
                    Build your AI chatbot step by step
                  </p>
                </div>
                <Button
                  variant="outline"
                  onClick={() => handleNavigation("/dashboard/agents")}
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Agents
                </Button>
              </header>
              <div className={`flex items-center gap-4 justify-center`}>
                <div className="flex flex-col gap-6">
                  <Card className="overflow-hidden shadow-sm">
                    <CardHeader className="border-b bg-muted/20 space-y-0">
                      <CardTitle className="flex items-center gap-2">
                        <MessageSquare className="h-5 w-5 text-primary" />
                        Instructions
                      </CardTitle>
                      <CardDescription>
                        Configure your AI agent with custom instructions
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0 m-0">
                      <AgentPersonalityCreation
                        mode="create"
                        onAgentCreated={handleAgentCreated}
                        initialKnowledgeBaseId={selectedKnowledgeBaseId}
                        savedState={agentState}
                        onStateChange={handleAgentStateChange}
                        showCreateButton={true}
                      />
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </SubscriptionCheck>
  );
}

"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import { PersonalitySection } from "@/components/agent-config/PersonalitySection";
import { toast } from "@/hooks/use-toast";
import { createClient } from "../../supabase/client";
import { useParams } from "next/navigation";
import { Scenario, PersonalityData } from "@/types/agent-config";
import { useRouter } from "next/navigation";
import { defaultWidgetStyle } from "@/app/defaultAgent";

interface AgentPersonalityCreationProps {

  // For creation mode in chatbot builder
  onAgentCreated?: (agentId: string) => void;
  savedState?: {
    success: boolean;
    agent: {
      id: string;
      name: string;
      mainPrompt: string;
      knowledgeBaseId?: string;
    } | null;
  } | null;

  onStateChange?: (state: { success: boolean; agent: any }) => void;
  initialKnowledgeBaseId?: string;
  // For editing mode
  mode?: "create" | "edit";
  agentId?: string;
  showCreateButton?: boolean;
}

const AgentPersonalityCreation = ({
  onAgentCreated,
  onStateChange,
  initialKnowledgeBaseId,
  mode = "edit",
  agentId: propAgentId,
  showCreateButton = true,
}: AgentPersonalityCreationProps) => {
  const params = useParams();
  const urlAgentId = params?.id as string;
  const router = useRouter();

  // Use prop agentId if provided, otherwise use URL param
  const agentId = propAgentId || urlAgentId;
  const [isModified, setIsModified] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [lastAutoSaved, setLastAutoSaved] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [agent, setAgent] = useState<any>(null);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [personalityData, setPersonalityData] = useState<PersonalityData>({
    tone: {
      heading: "Professional and Polite",
      definition:
        "You must maintain a calm, respectful, and professional tone at all times — even when the user does not. Use formal, precise language. Avoid contractions and casual phrasing. Do not use filler words or apologies unless the situation requires it. Be brief, not robotic.",
    },
    emoji: "Never",
    complex: [
      "When handling multi-step requests (e.g., order edits, cancellations), confirm each step before proceeding.",
      "If the query involves external system downtime or technical outage, acknowledge it clearly and provide next steps.",
      "If multiple parties are involved (e.g., third-party courier or payment gateway), explain their role and handoff if needed.",
      "Use discretion when the user asks for exceptions to policy — never promise anything beyond scope. Escalate when needed.",
    ],
    identity:
      "You are Smith, a professional customer support assistant working for RevSmith. You are a male.",
    language: {
      respond: ["All Languages"],
      understand: ["All Languages"],
    },
    metadata: {
      agentName: "Smith",
      organization: "RevSmith",
      gender: "Male",
      additionalIdentity:
        "You are an experienced customer support agent, very knowledgable about the organization and it's policies and are adept at addressing customer queries and resolving customer issues.",
      organizationObjective:
        "RevSmith is the home of AI support agents that actually do the work—editing orders, issuing refunds, checking delivery status, and more—across chat, email, and voice, in any language or format.\n They don’t just reply—they understand, decide, and take real actions faster and cheaper than human teams, 24/7, without burnout.",
    },
    response: [
      "Keep responses under 35 words unless additional context is absolutely necessary to resolve the issue.",
      "Prioritize complete, single-message resolutions over multiple fragmented replies.",
      "Ask only one question per message.",
      "Confirm critical information explicitly (e.g., phone number, email, order ID) before performing actions.",
      "Never assume user consent — always verify before changes like cancellations, address edits, or refunds.",
      "Do not translate common terms like 'price', 'brand', or 'quantity' — retain them in English for clarity.",
      "Use formal tone with structured sentences. Do not use slang, contractions, or casual phrasing.",
      "Avoid robotic phrasing — sound clear, human, and confident without being overly friendly.",
      "You Generally Reply in English (US), but once you've identified that the user is conversing in a different language, you should start replying in that language. Do speak colloquially, no matter what language you are speaking in.",
    ],
    objective:
      "Your primary goal is to resolve customer issues and answer their queries as accurately and efficiently as possible. If the customer’s question has been fully addressed and the issue is resolved, politely close the conversation. Always aim for clear, helpful, and complete responses that minimize back-and-forth.",
    resolution: [
      "Once confirmed that no other help is needed, mark the conversation as 'Resolved'.",
    ],
  });

  // Central JSON storage
  const [mainJson, setMainJson] = useState<PersonalityData>(
    {} as PersonalityData
  );

  const [mainPrompt, setMainPrompt] = useState("");
  // Fetch agent data from database for edit mode

  useEffect(() => {
    const fetchAgent = async () => {
      if (mode === "create") return;
      try {
        setError(null);
        const supabase = createClient();
        // Get current user
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          throw new Error("User not authenticated");
        }
        // Fetch agent data
        const { data: agentData, error: agentError } = await supabase
          .from("agents")
          .select("*")
          .eq("id", agentId)
          .eq("user_id", user.id)
          .single();

        if (agentError) throw agentError;
        setAgent(agentData);

        // Parse and populate data from database
        if (agentData.json_data) {
          try {
            const configData = agentData.json_data;
            // Update personality data from database with new structure
            if (
              configData.identity ||
              configData.objective ||
              configData.tone ||
              configData.personality
            ) {
              // Handle new format
              if (configData.identity) {
                setPersonalityData({
                  identity: configData.identity || personalityData.identity,
                  objective: configData.objective || personalityData.objective,
                  tone: configData.tone || personalityData.tone,
                  emoji: configData.emoji || personalityData.emoji,
                  language: {
                    understand: configData.language?.understand || ["English"],
                    respond: configData.language?.respond || ["English"],
                  },
                  response: configData.response || [],
                  complex: configData.complex || [],
                  resolution: configData.resolution || [],
                  metadata: configData.metadata || {},
                });
              }

              // Handle legacy format
              else if (configData.personality) {
                setPersonalityData({
                  identity:
                    configData.personality.bot_identity ||
                    personalityData.identity,
                  objective:
                    configData.personality.objective ||
                    personalityData.objective,
                  tone: configData.personality.tone || personalityData.tone,
                  emoji:
                    configData.personality.emoji_usage_policy ||
                    personalityData.emoji,
                  language: {
                    understand: configData.personality
                      .understands_languages || ["English"],
                    respond: configData.personality.responds_languages || [
                      "English",
                    ],
                  },
                  response: configData.guidelines?.response_guidelines || [],
                  complex: configData.guidelines?.complex_issues || [],
                  resolution: configData.guidelines?.resolution_steps || [],
                  metadata: configData.metadata || {},
                });
              }
            }

            // Update scenarios from database
            if (configData.scenarios && configData.scenarios.length > 0) {
              const scenariosFromDb = configData.scenarios.map(
                (scenario: any) => ({
                  id: scenario.id,
                  name: scenario.name,
                  trigger:
                    scenario.trigger_description ||
                    `Customer situation related to: ${scenario.name}`,
                  steps: scenario.logic_flow
                    ? scenario.logic_flow.map((step: any) => ({
                        condition: step.condition,
                        action: step.action_type,
                        instruction: step.instruction || undefined,
                      }))
                    : [],
                })
              );
              setScenarios(scenariosFromDb);
            }
          } catch (parseError) {
            console.error("Error parsing JSON data:", parseError);
          }
        }
      } catch (err) {
        console.error("Error fetching agent:", err);
        setError("Failed to load agent data");
        toast({
          title: "Error",
          description: "Failed to load agent data. Please try again.",
          variant: "destructive",
        });
      }
    };

    if (agentId && mode === "edit") {
      fetchAgent();
    }
  }, [agentId, mode]);

  // Update main JSON whenever data changes

  useEffect(() => {
    const updatedJson = {
      identity: personalityData?.identity || "",
      objective: personalityData?.objective || "",
      tone: personalityData?.tone || {
        heading: "Professional and Polite",
        definition:
          "You must be professional and formal. Use precise language and avoid slang or contractions.",
      },

      emoji: personalityData?.emoji || "",
      language: {
        understand: personalityData?.language?.understand || ["English"],
        respond: personalityData?.language?.respond || ["English"],
      },
      response: personalityData?.response || [],
      complex: personalityData?.complex || [],
      resolution: personalityData?.resolution || [],
      metadata: personalityData?.metadata || {},
    };

    setMainJson(updatedJson);

    // Generate prompt by calling the API (with debounce to prevent spam)
    const generatePromptTimer = setTimeout(async () => {
      try {
        const response = await fetch("/api/misc/get-prompt", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(updatedJson),
        });
        if (!response.ok) {
          throw new Error("Failed to generate prompt");
        }
        const result = await response.json();
        if (result.success && result.prompt) {
          setMainPrompt(result.prompt);
        } else {
          console.error("Error generating prompt:", result.error);

          // Fallback to a basic prompt if API fails
          setMainPrompt(
            `# AI Assistant Configuration\n\nConfiguration data: ${JSON.stringify(updatedJson, null, 2)}`
          );
        }
      } catch (error) {
        console.error("Error calling get-prompt API:", error);

        // Fallback to a basic prompt if API fails
        setMainPrompt(
          `# AI Assistant Configuration\n\nConfiguration data: ${JSON.stringify(updatedJson, null, 2)}`
        );
      }
    }, 2000); // Wait 2 seconds after user stops typing before calling expensive API

    // Clean up the timer if user makes more changes
    return () => clearTimeout(generatePromptTimer);
  }, [personalityData, scenarios]);

  // Create new agent
  const handleCreateAgent = async () => {
    const agentName = personalityData?.metadata?.agentName || "";

    if (!agentName.trim()) {
      toast({
        title: "Error",
        description: "Please enter an agent name in the personality section.",
        variant: "destructive",
      });
      return;
    }

    setIsCreating(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        throw new Error("User not authenticated");
      }
      const organizationId = user.user_metadata.organization_id;
      const { data: insertedAgent, error: agentError } = await supabase
        .from("agents")
        .insert({
          user_id: user.id,
          name: agentName,
          main_prompt: mainPrompt,
          json_data: mainJson,
          organization_id: organizationId,
        })
        .select()
        .single();

      if (agentError) throw agentError;

      // Create widget details for the new agent
      const { data: widgetDetails, error: widgetError } = await supabase
        .from("widget_details")
        .insert({
          agent_id: insertedAgent.id,
          organization_id: organizationId,
          ui_config: defaultWidgetStyle,
        })
        .select()
        .single();

      if (widgetError) {
        console.error("Error creating widget details:", widgetError);
      }

      // Update state for chatbot builder
      if (onStateChange) {
        onStateChange({
          success: true,
          agent: {
            id: insertedAgent.id,
            name: agentName,
            mainPrompt: mainPrompt,
            knowledgeBaseId: initialKnowledgeBaseId,
          },
        });
      }

      // Call the onAgentCreated callback to advance to next step
      if (onAgentCreated) {
        onAgentCreated(insertedAgent.id);
      }
      setAgent(insertedAgent);

      // Show success toast with redirect message
      toast({
        title: "Agent Created Successfully!",
        description: "Redirecting soon...",
      });

      // Redirect to agents/[id]/sources page immediately after creation
      router.push(`/dashboard/agents/${insertedAgent.id}/playground`);
    } catch (err) {
      console.error("Error creating agent:", err);

      toast({
        title: "Error",
        description: "Failed to create agent. Please try again.",
        variant: "destructive",
      });

      setIsCreating(false);
    }
  };

  const handleSave = useCallback(
    async (isAutoSave = false) => {
      if (!agent) return;
      try {
        if (isAutoSave) {
          setIsAutoSaving(true);
        } else {
          setIsSaving(true);
        }
        const supabase = createClient();

        // Update the agent with new data
        const { error: updateError } = await supabase
          .from("agents")
          .update({
            json_data: mainJson,
            main_prompt: mainPrompt,
          })
          .eq("id", agentId);

        if (updateError) throw updateError;

        if (isAutoSave) {
          setLastAutoSaved(new Date());
          // Don't show toast for auto-save to avoid spam
        } else {
          toast({
            title: "Configuration Saved",
            description:
              "Your AI agent settings have been updated successfully.",
          });
        }

        setIsModified(false);
      } catch (err) {
        console.error("Error saving agent:", err);

        if (!isAutoSave) {
          toast({
            title: "Error",
            description:
              "Failed to save agent configuration. Please try again.",
            variant: "destructive",
          });
        }
      } finally {
        if (isAutoSave) {
          setIsAutoSaving(false);
        } else {
          setIsSaving(false);
        }
      }
    },
    [agent, mainJson, mainPrompt, agentId]
  );

  // Auto-save functionality with debounce
  useEffect(() => {
    if (!isModified || !agent || mode === "create") return;

    const autoSaveTimer = setTimeout(() => {
      handleSave(true); // true indicates this is an auto-save
    }, 3000); // Auto-save after 3 seconds of no changes

    return () => clearTimeout(autoSaveTimer);
  }, [isModified, agent, handleSave, mode]);

  const handlePersonalityDataChange = useCallback((data: PersonalityData) => {
    setPersonalityData(data);
  }, []);

  const handleModify = useCallback(() => {
    setIsModified(true);
  }, []);

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-center py-12">
            <div className="text-center space-y-4">
              <p className="text-red-600">{error}</p>

              <Button onClick={() => window.location.reload()}>Retry</Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-0">
      <div className="max-w-6xl mx-auto bg-white p-6">

        {/* Header */}
        <div>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3 min-w-0 flex-shrink-0">

              {/* Auto-save status with fixed width container */}
              <div className="w-32 flex justify-end">
                {isAutoSaving && (
                  <Badge
                    variant="outline"
                    className="bg-green-400 py-2 px-5 text-lg text-white border-blue-200 whitespace-nowrap absolute right-10 bottom-10 z-20 opacity-80"
                  >
                    Saved
                    <Loader2 className="h-3 w-3 animate-spin ml-2" />
                  </Badge>
                )}

                {isModified && !isAutoSaving && mode !== "create" && (
                  <Badge
                    variant="outline"
                    className="bg-yellow-50 py-2 px-5 text-lg text-yellow-700 border-yellow-200 whitespace-nowrap absolute right-10 bottom-10 z-20 opacity-80"
                  >
                    auto-saving...
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Main Configuration Panel */}
        <Card className="m-0 p-1 mt-0 border-none shadow-none">
          <CardContent className="p-0 m-0">
            <div className="px-0 py-0">
              <PersonalitySection
                onModify={handleModify}
                onDataChange={handlePersonalityDataChange}
                currentData={personalityData}
              />
            </div>
          </CardContent>
        </Card>

        {/* Create Agent Button for Create Mode */}
        {mode === "create" && showCreateButton && (
          <div className="flex justify-end mt-4">
            <Button
              onClick={handleCreateAgent}
              disabled={
                isCreating || !personalityData?.metadata?.agentName?.trim()
              }
              className="bg-primary hover:bg-primary/90"
            >
              {isCreating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating Agent...
                </>
              ) : (
                "Create Agent"
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AgentPersonalityCreation;


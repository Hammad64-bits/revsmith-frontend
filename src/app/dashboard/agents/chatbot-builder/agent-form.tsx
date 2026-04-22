"use client";

import AgentSettingsForm from "@/components/agent-settings-form";

interface AgentFormProps {
  onAgentCreated: (agentId: string) => void;
  initialKnowledgeBaseId?: string;
  savedState: {
    success: boolean;
    agent: {
      id: string;
      name: string;
      mainPrompt: string;
      knowledgeBaseId?: string;
    } | null;
  } | null;
  onStateChange: (state: AgentFormProps['savedState']) => void;
}


export default function AgentForm({ 
  onAgentCreated, 
  initialKnowledgeBaseId,
  savedState,
  onStateChange 
}: AgentFormProps) {
  return (
    <AgentSettingsForm
      mode="create"
      onAgentCreated={onAgentCreated}
      savedState={savedState}
      onStateChange={onStateChange}
      initialKnowledgeBaseId={initialKnowledgeBaseId}
    />
  );
}

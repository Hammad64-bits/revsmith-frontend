"use client";
import useDashboard from "@/hooks/use-dashboard";
import Card from "./Card";
function AgentsCards() {
  const {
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
  } = useDashboard();
  console.log("agents", agents);
  return (
    <div className="agents-cards-container">
      {agents.map((agent, index) => (
        <Card
          id={agent.id}
          key={index}
          name={agent.name}
          status={agent.is_active}
          channels={{
            whatsapp: agent.has_whatsapp,
            instagram: agent.has_instagram,
            messenger: agent.has_messenger,
          }}
          conversations={agent.conversation_count_total}
          messages={agent.conversation_open_count}
          tasks={agent.human_open_conversations}
          primaryColor={agent.ui_config?.primaryColor}
          openAi={agent.conversation_open_count}
          openHum={agent.human_open_conversations}
        />
      ))}
    </div>
  );
}

export default AgentsCards;

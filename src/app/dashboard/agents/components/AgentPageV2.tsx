import TitleBar from "@/app/dashboard/components/TitleBar";
import AgentsCards from "./AgentsCards";

function AgentPageV2() {
  return (
    <div className="container-dashboard max-w-7xl mx-auto">
      <TitleBar
        title="Agents"
        description="Manage your AI agents"
        button={true}
        />
      <AgentsCards />
    </div>
  );
}

export default AgentPageV2;

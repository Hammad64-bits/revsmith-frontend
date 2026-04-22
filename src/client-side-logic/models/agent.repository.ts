import { ClientBaseManager } from "./baseManager";


interface Agent {
    id: string;
    agent_name: string;
    organization_id: string;
}
export class AgentRepository extends ClientBaseManager<Agent> {
    tablename = "agents";

    async getAgent(agentId: string) {
        return this.findBy({ id: agentId });
    }
    
}


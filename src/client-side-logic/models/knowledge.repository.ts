import { ClientBaseManager } from "./baseManager";


interface KnowledgeBase {
    agent_id: string;
    knowledge_base_id: string;
}
export class KnowledgeBaseRepository extends ClientBaseManager<KnowledgeBase> {
    tablename = "knowledge_bases";

    async getKnowledgeBaseByAgentId(agentId: string) {
        return this.findBy({ agent_id: agentId });
    } 
    
}


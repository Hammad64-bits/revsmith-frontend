import { BaseManager } from "./baseManager";

export interface Agent {
    id: string;
    max_time_to_close: number;
    is_active:boolean;
    human_handoff: boolean;
}

class AgentManager extends BaseManager<Agent> {
    tablename = 'agents';
  
    constructor(isAdmin: boolean = false) {
      super(isAdmin);
    }
  
    async getById(id: string){
      return this.findOne({ id })
    }

    async updateActiveStatus(id: string, is_active: boolean){
        return this.update({ id }, { is_active })
    }

    async updateHumanHandoffStatus(id: string, human_handoff: boolean){
        return this.update({ id }, { human_handoff })
    }
  
  }
  
  export function getAgentManager(isAdmin: boolean = false) {
    const agentManager = new AgentManager(isAdmin);
    return agentManager;
  }
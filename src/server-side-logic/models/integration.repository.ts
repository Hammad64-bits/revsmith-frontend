import { BaseManager } from './baseManager';
import { ExternalIntegrationTool } from './external_integration_tool.repository';
import { CustomIntegrationTool } from './custom-integration-tool.repository';

export enum IntegrationType {
  EXTERNAL = "external",
  CUSTOM = "custom",
}

export interface Integration {
  id: number;
  agent_id: string;
  organization_id: string;
  apps: string
  type: IntegrationType
  is_active?: boolean  
  external_integration_tool: ExternalIntegrationTool[]
  custom_integration_tool: CustomIntegrationTool[]
}

class IntegrationManager extends BaseManager<Integration> {
  tablename = 'integration';

  constructor(isAdmin: boolean = false) {
    super(isAdmin);
  }

  async getIntegrationByAgentId(agentId: string){
    return this.findMany({ agent_id: agentId })
  }

  async getExternalSavedActions(agentId: string, appName: string){
    return this.findOne({ agent_id: agentId,type: IntegrationType.EXTERNAL, apps: appName }, 
      ["id", "created_at", "agent_id","external_integration_tool(id,action_id,external_action!action_id(id,action_name))"]
    )

  }

  async getExternalAndCustomActions( agentId: string, organizationId?: string ) {
    const whereClause: any = { agent_id: agentId };
    if (organizationId) {
      whereClause.organization_id = organizationId;
    }
    
    return this.findMany(whereClause, 
      ["id", "created_at", "agent_id","organization_id","type","apps","is_active","external_integration_tool(id,action_id,external_action!action_id(id,action_name,description,method)),custom_integration_tool(name,is_active,description)"]
    )
  }

  async deleteIntegration(id: number){
    return this.deleteById(id)
  }

  async getIntegrationById(integrationId: number){
    return this.findOne({ id: integrationId })
  }

}

export function getIntegrationManager(isAdmin: boolean = false) {
  return new IntegrationManager(isAdmin);
}
import { BaseManager } from './baseManager';
import { ExternalAction } from './external_action.reposioty';

export interface ExternalIntegrationTool {
  id: number;
  action_id: number;
  external_action: ExternalAction
  integration_id: number;
}

export interface CreateExternalIntegrationTool {
  action_id: number;
  integration_id: number;
  user_id: string;
  organization_id: string;
}

class ExternalIntegrationToolManager extends BaseManager<ExternalIntegrationTool> {
  tablename = 'external_integration_tool';

  constructor(isAdmin: boolean = false) {
    super(isAdmin);
  }

  async createExternalIntegrationTool(externalIntegrationTool: CreateExternalIntegrationTool){
    return this.createOne(externalIntegrationTool)
  }

  async deleteExternalIntegrationTool(integrationActionId: number){
    return this.deleteById(integrationActionId)
  }
  
  async getExternalIntegrationToolBy(actionId: number, integrationId: number){
    return this.findOne({ action_id: actionId, integration_id: integrationId })
  }

  async deleteExternalIntegrationToolByIntegrationId(integrationId: number){
    return this.deleteBy({ integration_id: integrationId })
  }
  
}

export function getExternalIntegrationToolManager(isAdmin: boolean = false) {
  const externalIntegrationToolManager = new ExternalIntegrationToolManager(isAdmin);
  return externalIntegrationToolManager;
}
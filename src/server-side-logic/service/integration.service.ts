import { getExternalIntegrationToolManager } from "../models/external_integration_tool.repository";
import { getExternalActionManager } from "../models/external_action.reposioty";
import { getIntegrationManager, IntegrationType } from "../models/integration.repository";
import { waitUntil } from "@vercel/functions";
import { fastApiRestApiService } from "./fast-api.rest-api.service";
interface savedActions{
    integrationActionId: number
    actionName: string
    description: string
    method: string
}

interface unsavedActions{
    actionName: string
    actionId: number
    description: string
    method: string
}

class IntegrationService {

  async getActionsListByAppName(agentId: string,appName: string){
    let isConnected = false
    const savedActions: savedActions[] = []
    const unsavedActions: unsavedActions[] = []
    const externalActionManager = getExternalActionManager(true)
    const integrationManager = getIntegrationManager(true);

    const availableActions = await externalActionManager.getExternalActionByNames(appName)
    const integration = await integrationManager.getExternalSavedActions(agentId, appName)

    if(integration){
        for (const tool of integration.external_integration_tool) {
            savedActions.push({ integrationActionId: tool.id, actionName: tool.external_action.action_name,description:tool.external_action.description,method:tool.external_action.method })
        }
        isConnected = true
    }

    for (const action of availableActions) {
        if(!savedActions.some(savedAction => savedAction.actionName === action.action_name)){
            unsavedActions.push({ 
                actionName: action.action_name, 
                actionId: action.id,
                description: action.description,
                method: action.method
            })
        }
    }

    return { savedActions, unsavedActions, isConnected , integrationId: integration?.id}
  }

  async saveExternalAction( appId: number, actionId: number, userId: string, organizationId: string ){
    const externalIntegrationToolManager = getExternalIntegrationToolManager(true)
    const [existingIntegration, Integration] = await Promise.all([
      externalIntegrationToolManager.getExternalIntegrationToolBy(actionId, appId), 
      getIntegrationManager(true).getIntegrationById(appId)
    ])

    if(existingIntegration) {
      throw new Error("Action already exists")
    }

    waitUntil(fastApiRestApiService.removeAppfromCache(Integration.agent_id, Integration.apps))

    return externalIntegrationToolManager.createExternalIntegrationTool({
      action_id: actionId,
      integration_id: appId,
      user_id: userId,
      organization_id: organizationId
    })
    
  }

  async deleteExternalAction(integrationActionId: number, agentId: string, appName: string){
    const externalIntegrationToolManager = getExternalIntegrationToolManager(true)
    waitUntil(fastApiRestApiService.removeAppfromCache(agentId, appName))
    return externalIntegrationToolManager.deleteExternalIntegrationTool(integrationActionId)
  }

  async getAllActionsList(agentId: string, organizationId?: string){
    const actionsNames: string[] = []
    const integrationManager = getIntegrationManager(true);
    
    const integrations = await integrationManager.getExternalAndCustomActions(agentId,organizationId)

    for (const integration of integrations) {

        if(integration.type === IntegrationType.EXTERNAL){
            actionsNames.push(...integration.external_integration_tool.map(tool => tool.external_action.action_name))
        }

        else if(integration.type === IntegrationType.CUSTOM){
            actionsNames.push(...integration.custom_integration_tool
                .filter(tool => tool.is_active !== false) 
                .map(tool => tool.name));
        }
        
    }

    return actionsNames
  }

  async removeApp(appId: number, agentId: string, appName: string){
    const integrationManager = getIntegrationManager(true);
    
    const externalIntegrationToolManager = getExternalIntegrationToolManager(true)
    await externalIntegrationToolManager.deleteExternalIntegrationToolByIntegrationId(appId)
    await integrationManager.deleteIntegration(appId)
    waitUntil(fastApiRestApiService.removeAppfromCache(agentId, appName))
  }
  
}   

export const integrationService = new IntegrationService();
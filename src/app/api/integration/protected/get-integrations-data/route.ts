import { NextRequest, NextResponse } from "next/server";
import { getIntegrationManager, IntegrationType } from "@/server-side-logic/models/integration.repository";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { agentId, organizationId } = body;

        if (!agentId) {
            return NextResponse.json(
                { error: "Agent ID is required" },
                { status: 400 }
            );
        }

        if (!organizationId) {
            return NextResponse.json(
                { error: "Organization ID is required" },
                { status: 400 }
            );
        }

        const integrationManager = getIntegrationManager(true);
        const integrations = await integrationManager.getExternalAndCustomActions(agentId, organizationId);

        const availableApps = ['shopify', 'calendly', 'freshdesk', 'zendesk', 'google-sheets'];
        
        const integrationsData = [];
        const allEnabledActions = [];

        for (const integration of integrations) {
            if (integration.type === IntegrationType.EXTERNAL) {
                const enabledActions = integration.external_integration_tool.map(tool => ({
                    name: tool.external_action.action_name,
                    description: tool.external_action.description,
                    type: 'external' as const,
                    appName: integration.apps,
                    integrationId: integration.id,
                    actionId: tool.action_id,
                    method: tool.external_action.method
                }));

                allEnabledActions.push(...enabledActions);

                integrationsData.push({
                    appName: integration.apps,
                    isConnected: integration.is_active ?? false,
                    integrationId: integration.id,
                    enabledActionsCount: enabledActions.length,
                    enabledActions: enabledActions
                });
            } else if (integration.type === IntegrationType.CUSTOM) {
                const customActions = integration.custom_integration_tool
                    .filter(tool => tool.is_active !== false)
                    .map(tool => ({
                        name: tool.name,
                        description: tool.description || 'Custom integration tool',
                        type: 'custom' as const,
                        integrationId: integration.id
                    }));

                allEnabledActions.push(...customActions);
            }
        }

        for (const appName of availableApps) {
            if (!integrationsData.find(i => i.appName === appName)) {
                integrationsData.push({
                    appName,
                    isConnected: false,
                    integrationId: null,
                    enabledActionsCount: 0,
                    enabledActions: []
                });
            }
        }
        
        return NextResponse.json({
            success: true,
            data: {
                integrations: integrationsData,
                enabledActions: allEnabledActions
            }
        });
    } catch (error: any) {
        console.error('Failed to get integrations data:', error);
        return NextResponse.json(
            { error: error.message || "Failed to get integrations data" },
            { status: 500 }
        );
    }
}


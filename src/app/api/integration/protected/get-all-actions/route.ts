import { NextRequest, NextResponse } from "next/server";
import { getIntegrationManager, IntegrationType } from "@/server-side-logic/models/integration.repository";
import { createClient } from "../../../../../../supabase/server";


export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { agentId } = body;

        if (!agentId) {
            return NextResponse.json(
                { error: "Agent ID is required" },
                { status: 400 }
            );
        }

        const supabase = await createClient();
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        
        if (userError || !user) {
            return NextResponse.json(
                { error: "User not authenticated" },
                { status: 401 }
            );
        }

        const { data: userData, error: orgError } = await supabase
            .from('users')
            .select('organization_id')
            .eq('id', user.id)
            .single();

        if (orgError || !userData) {
            return NextResponse.json(
                { error: "Failed to fetch user organization" },
                { status: 500 }
            );
        }

        const organizationId = userData.organization_id;
        
        
        const integrationManager = getIntegrationManager(true);
        const integrations = await integrationManager.getExternalAndCustomActions(agentId, organizationId);

        const actions: Array<{
            name: string;
            description: string;
            type: 'external' | 'custom';
            appName?: string;
            integrationId: number;
            actionId?: number;
            method?: string;
        }> = [];

        for (const integration of integrations) {
            if(integration.type === IntegrationType.EXTERNAL){
                for (const tool of integration.external_integration_tool) {
                    actions.push({
                        name: tool.external_action.action_name,
                        description: tool.external_action.description,
                        type: 'external',
                        appName: integration.apps,
                        integrationId: integration.id,
                        actionId: tool.action_id,
                        method: tool.external_action.method
                    });
                }
            } else if(integration.type === IntegrationType.CUSTOM){
                for (const tool of integration.custom_integration_tool) {
                    if (tool.is_active !== false) {
                        actions.push({
                            name: tool.name,
                            description: tool.description || 'Custom integration tool',
                            type: 'custom',
                            integrationId: integration.id
                        });
                    }
                }
            }
        }
        
        return NextResponse.json({
            success: true,
            data: actions
        });
    } catch (error: any) {
        console.error('Failed to get all actions:', error);
        return NextResponse.json(
            { error: error.message || "Failed to get all actions" },
            { status: 500 }
        );
    }
} 
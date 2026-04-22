"use client"

import React, { useState, useEffect } from 'react'
import { useParams } from "next/navigation";
import StyleCustomizer from "@/components/widget-page/StyleCustomizer";
import { createClient } from '../../../../../../supabase/client';
import { WidgetDetailsRepository } from '@/client-side-logic/models/widgetDetails.repository';
import { AgentRepository } from '@/client-side-logic/models/agent.repository';
import { WidgetStyle, defaultWidgetStyle } from '@/app/defaultAgent';
import ChatWidget from '@/components/chat-widget/chat-widget';

export default function WidgetPage() {

  const params = useParams();
  const [organizationId, setOrganizationId] = useState("");
  const [currentWidget, setCurrentWidget] = useState({});
  // Widget styling state
  const [widgetStyle, setWidgetStyle] = useState<WidgetStyle>(defaultWidgetStyle);
  

  const supabase = createClient();
  const [knowledgeBaseId, setKnowledgeBaseId] = useState("");
  const fetchKnowledgeBaseId = async () => {
    const { data, error } = await supabase.from("knowledge_bases").select("id").eq("agent_id", params.id).single();
    if (error) {
      console.error("Error fetching knowledge base ID:", error);
    } else {
      setKnowledgeBaseId(data.id);
    }
  };

  useEffect(() => {
  
    fetchKnowledgeBaseId();
    fetchWidgetDetails();
    fetchOrganizationId().then((orgId) => {
      setOrganizationId(orgId as unknown as string);
    });
  }, [params.id]);

  
  const fetchWidgetDetails = async () => {
    const widgetDetailsRepository = new WidgetDetailsRepository();
    const widgetDetails = await widgetDetailsRepository.getWidgetDetailsByAgentId(params.id as string);
    setCurrentWidget(widgetDetails[0].ui_config);

    
    // Merge fetched data with default values to ensure all properties exist
    const fetchedConfig = widgetDetails[0].ui_config as any;
    setWidgetStyle(prev => ({
      ...prev,
      ...fetchedConfig,
      // Ensure these properties have default values if missing from database
      chatBottom: fetchedConfig.chatBottom || prev.chatBottom,
      chatLeftRight: fetchedConfig.chatLeftRight || prev.chatLeftRight,
    }));
 
  
  };

  useEffect(() => {
    console.log('currentWidget in useEffect:::', currentWidget);
  }, [currentWidget]);

  // Function to update styling
  const updateWidgetStyle = (updates: Partial<typeof widgetStyle>) => {
    setWidgetStyle(prev => ({
      ...prev,
      ...updates
    }));
  };

  const fetchOrganizationId = async () => {
    const agentRepository = new AgentRepository();
    const agent = await agentRepository.getAgent(params.id as string);
    const organizationId = agent[0].organization_id as string;
    return organizationId;
  };

  return (
    <div className="container mx-auto pt-4 space-y-6">
      <div className="grid  md:grid-cols-4 gap-6">
        <div className=" md:col-span-2">
          <ChatWidget 
            widgetStyle={widgetStyle}
            agentId={params.id as string}
            organizationId={organizationId}
            knowledgeBaseId={knowledgeBaseId}
            isPreview={true}
          />
        </div>
        <div className="md:col-span-2">
          <StyleCustomizer 
            widgetStyle={widgetStyle}
            updateWidgetStyle={updateWidgetStyle}
            params={{ id: params.id as string }}
            organizationId={organizationId}
          />
        </div>
      </div>
    </div>
  )
}
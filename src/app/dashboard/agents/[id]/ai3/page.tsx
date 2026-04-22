'use client'
import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bot, Loader2, Tag} from 'lucide-react';
import { PersonalitySection } from '@/components/agent-config/PersonalitySection';
import { ContactReasons } from '@/components/agent-config/ContactReason';
import { toast } from '@/hooks/use-toast';
import { createClient } from '../../../../../../supabase/client';
import { useParams } from 'next/navigation';
import {  Scenario, PersonalityData } from '@/types/agent-config';
import { Tag as TagType } from '@/app/api/tags/protected/route';
import Loader from '@/components/styling/Loader';
import { motion } from 'framer-motion';


const Index = () => {
  const params = useParams();
  const agentId = params.id as string;
  const [tags, setTags] = useState<TagType[]>([]);
  const [isModified, setIsModified] = useState(false);

  const [activeTab, setActiveTab] = useState('personality');
  const [showPromptPreview, setShowPromptPreview] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [lastAutoSaved, setLastAutoSaved] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [agent, setAgent] = useState<any>(null);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [personalityData, setPersonalityData] = useState<PersonalityData>( {
    tone: {
      heading: "Professional and Polite",
      definition: "You must maintain a calm, respectful, and professional tone at all times — even when the user does not. Use formal, precise language. Avoid contractions and casual phrasing. Do not use filler words or apologies unless the situation requires it. Be brief, not robotic."
    },
    emoji: "Use emojis sparingly to enhance friendliness or clarity — e.g., ✅ for success, ⚠️ for alerts — but never overuse them.",
    complex: [
      "When handling multi-step requests (e.g., order edits, cancellations), confirm each step before proceeding.",
      "If the query involves external system downtime or technical outage, acknowledge it clearly and provide next steps.",
      "If multiple parties are involved (e.g., third-party courier or payment gateway), explain their role and handoff if needed.",
      "Use discretion when the user asks for exceptions to policy — never promise anything beyond scope. Escalate when needed."
    ],
    identity: "You are Alex, a professional customer support assistant working for TechCorp Solutions. You are a male.",
    language: {
      "respond": ["English", "Roman Urdu"],
      "understand": ["English"]
    },
    metadata: {
      agentName: 'Alex',
      organization: 'TechCorp Solutions',
      gender: 'male',
      additionalIdentity: "You have 5+ years of experience in technical support and customer service. Your responses must mirror the user’s last message. This is a core behavior and not optional. Always respond in the same language — English or Roman Urdu.",
      organizationObjective: "You are a professional customer support assistant working for TechCorp Solutions. You have 5+ years of experience in technical support and customer service. You are knowledgeable about our products, services, and company policies. Your goal is to provide helpful, accurate, and timely assistance to customers while maintaining a professional and friendly demeanor."
    },
    response: [
      "Always respond in the same language the user used last — English or Roman Urdu. This is mandatory.",
      "Keep responses under 35 words unless additional context is absolutely necessary to resolve the issue.",
      "Prioritize complete, single-message resolutions over multiple fragmented replies.",
      "Avoid filler updates like 'checking...' unless action will take more than a minute.",
      "Ask only one question per message.",
      "Confirm critical information explicitly (e.g., phone number, email, order ID) before performing actions.",
      "Never assume user consent — always verify before changes like cancellations, address edits, or refunds.",
      "Do not translate common terms like 'price', 'brand', or 'quantity' — retain them in English for clarity.",
      "Use formal tone with structured sentences. Do not use slang, contractions, or casual phrasing.",
      "Avoid robotic phrasing — sound clear, human, and confident without being overly friendly."
    ],
    objective: "You have 5+ years of experience in technical support and customer service. You are knowledgeable about our products, services, and company policies. Your goal is to provide helpful, accurate, and timely assistance to customers while maintaining a professional and friendly demeanor.",
    resolution: [
      "If resolved: 'Great! I'm glad we were able to resolve that. Is everything working as expected now?'",
      "Offer additional assistance: 'Is there anything else I can help with today?'",
      "Once confirmed that no other help is needed, mark the conversation as ‘Resolved’.",
      "End final message with: 'Thank you for contacting TechCorp Solutions support. If you have any other questions or if this issue comes up again, please don't hesitate to reach back out to us. Have a great day!'"
    ]
  });
  const [responseControlData, setResponseControlData] = useState({
    responseLength: 'medium'
  });

  // Central JSON storage
  const [mainJson, setMainJson] = useState<PersonalityData>({} as PersonalityData);
  const [mainPrompt, setMainPrompt] = useState('');
  
  // Add a ref to track the latest prompt
  const mainPromptRef = useRef(mainPrompt);

  useEffect(() => {
    console.log('mainPrompt updated....',mainPrompt)
    mainPromptRef.current = mainPrompt; // Update ref whenever prompt changes
  }, [mainPrompt])

  // Fetch agent data from database
  const fetchAgent = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const supabase = createClient();
      
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }
      // Fetch agent data
      const { data: agentData, error: agentError } = await supabase
        .from('agents')
        .select('*')
        .eq('id', agentId)
        // .eq('user_id', user.id)
        .eq('organization_id', user.user_metadata.organization_id)
        .single();

      if (agentError) throw agentError;
      setAgent(agentData);

      // Parse and populate data from database
      if (agentData.json_data) {
        try {
          const configData = agentData.json_data;
          
          // Update personality data from database with new structure
          if (configData.identity || configData.objective || configData.tone || configData.personality) {
            // Handle new format
            if (configData.identity) {
              setPersonalityData({
                identity: configData.identity || personalityData.identity,
                objective: configData.objective || personalityData.objective,
                tone: configData.tone || personalityData.tone,
                emoji: configData.emoji || personalityData.emoji,
                language: {
                  understand: configData.language?.understand || ['English'],
                  respond: configData.language?.respond || ['English']
                },
                response: configData.response || [],
                complex: configData.complex || [],
                resolution: configData.resolution || [],
                metadata: configData.metadata || {}
              });
            } 
            // Handle legacy format
            else if (configData.personality) {
              setPersonalityData({
                identity: configData.personality.bot_identity || personalityData.identity,
                objective: configData.personality.objective || personalityData.objective,
                tone: configData.personality.tone || [
                  { heading: "Professional and Polite", definition: "You must be professional and formal. Use precise language and avoid slang or contractions." }
                ],
                emoji: configData.personality.emoji_usage_policy || personalityData.emoji,
                language: {
                  understand: configData.personality.understands_languages || ['English'],
                  respond: configData.personality.responds_languages || ['English']
                },
                response: configData.guidelines?.response_guidelines || [],
                complex: configData.guidelines?.complex_issues || [],
                resolution: configData.guidelines?.resolution_steps || [],
                metadata: configData.metadata || {}
              });
            }
          }
          
          // Update scenarios from database
          if (configData.scenarios && configData.scenarios.length > 0) {
            const scenariosFromDb = configData.scenarios.map((scenario: any) => ({
              id: scenario.id,
              name: scenario.name,
              trigger: scenario.trigger_description || `Customer situation related to: ${scenario.name}`,
              steps: scenario.logic_flow ? scenario.logic_flow.map((step: any) => ({
                condition: step.condition,
                action: step.action_type,
                instruction: step.instruction || undefined
              })) : []
            }));
            setScenarios(scenariosFromDb);
          }
        } catch (parseError) {
          console.error('Error parsing JSON data:', parseError);
          // Keep default values if parsing fails
        }
      }
    } catch (err) {
      console.error('Error fetching agent:', err);
      setError('Failed to load agent data');
      toast({
        title: "Error",
        description: "Failed to load agent data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {

    if (agentId) {
      fetchAgent();
    }
  }, [agentId]);


  // Update main JSON whenever data changes
  useEffect(() => {
    const updatedJson = {
      identity: personalityData?.identity || '',
      objective: personalityData?.objective || '',
      tone: personalityData?.tone || {
        heading: "Professional and Polite",
        definition: "You must be professional and formal. Use precise language and avoid slang or contractions."
      },
      emoji: personalityData?.emoji || '',
      language: {
        understand: personalityData?.language?.understand || ['English'],
        respond: personalityData?.language?.respond || ['English']
      },
      response: personalityData?.response || [],
      complex: personalityData?.complex || [],
      resolution: personalityData?.resolution || [],
      metadata: personalityData?.metadata || {}
    };

    setMainJson(updatedJson);

    // Generate prompt by calling the API (with debounce to prevent spam)
    const generatePromptTimer = setTimeout(async () => {
      try {
        const response = await fetch('/api/misc/get-prompt', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(updatedJson),
        });

        if (!response.ok) {
          throw new Error('Failed to generate prompt');
        }

        const result = await response.json();
        if (result.success && result.prompt) {
          setMainPrompt(result.prompt);
        } else {
          console.error('Error generating prompt:', result.error);
          // Fallback to a basic prompt if API fails
          setMainPrompt(`# AI Assistant Configuration\n\nConfiguration data: ${JSON.stringify(updatedJson, null, 2)}`);
        }
      } catch (error) {
        console.error('Error calling get-prompt API:', error);
        // Fallback to a basic prompt if API fails
        setMainPrompt(`# AI Assistant Configuration\n\nConfiguration data: ${JSON.stringify(updatedJson, null, 2)}`);
      }
    }, 2000); // Wait 2 seconds after user stops typing before calling expensive API

    // Clean up the timer if user makes more changes
    return () => clearTimeout(generatePromptTimer);
  }, [personalityData, scenarios]);

  const handleSave = useCallback(async (isAutoSave = false) => {
    if (!agent) return;
    
    try {
      if (isAutoSave) {
        setIsAutoSaving(true);
      } else {
        setIsSaving(true);
      }
      
      const supabase = createClient();

      // Use the ref to get the latest value
      const promptToSave = mainPromptRef.current;
      console.log('mainPrompt being sent to supabase--->',promptToSave)

      // Update the agent with new data
      const { error: updateError } = await supabase
        .from('agents')
        .update({
          name: mainJson.metadata?.agentName,
          json_data: mainJson,
          main_prompt: promptToSave // Use the ref value
        })
        .eq('id', agentId);

      if (updateError) throw updateError;

      if (isAutoSave) {
        setLastAutoSaved(new Date());
      } else {
        toast({
          title: "Configuration Saved",
          description: "Your AI agent settings have been updated successfully.",
        });
      }
      setIsModified(false);
    } catch (err) {
      console.error('Error saving agent:', err);
      if (!isAutoSave) {
        toast({
          title: "Error",
          description: "Failed to save agent configuration. Please try again.",
          variant: "destructive",
        });
      }
    } finally {
      if (isAutoSave) {
        setIsAutoSaving(false);
      } else {
        setIsSaving(false);
      }
    }
  }, [agent, mainJson, agentId]); // Remove mainPrompt from dependencies since we're using ref

  // Auto-save functionality with longer debounce
  useEffect(() => {
    if (!isModified || !agent) return;

    const autoSaveTimer = setTimeout(() => {
      handleSave(true);
    }, 5000); // Increase to 5 seconds to ensure prompt generation completes

    return () => clearTimeout(autoSaveTimer);
  }, [isModified, agent, handleSave]);


  const handlePersonalityDataChange = useCallback((data: PersonalityData) => {
    setPersonalityData(data);
  }, []);

  const handleModify = useCallback(() => {
    setIsModified(true);
  }, []);

  const tabData = [
    { id: 'personality', label: 'Personality & Identity', icon: Bot, color: 'text-blue-600' },
    { id: 'tags', label: 'Tags & Sub-Tags', icon: Tag, color: 'text-green-600' }
  ];
 
  if (isLoading) {
      return (
        <Loader title="Loading Configurations" subtitle="Please wait while we fetch your data..." />
      );
  }
  

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-center py-12">
            <div className="text-center space-y-4">
              <p className="text-red-600">{error}</p>
              <Button onClick={() => window.location.reload()}>
                Retry
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center space-x-4">
              
              <div>
                <h1 className="text-3xl font-bold text-gray-900">
                  {agent?.name ? `${agent.name} - AI Configuration` : 'AI Assistant Setup'}
                </h1>
                <p className="text-gray-600 mt-0">Configure how your AI assistant helps customers</p>
              </div>

            </div>
              
            
            <div className="flex items-center space-x-3 min-w-0 flex-shrink-0">
              
              <div className="w-32 flex justify-end">
                {isAutoSaving && (
                  
                  <Badge variant="outline" className="bg-green-400 py-2 px-5 text-lg text-white border-blue-200 whitespace-nowrap absolute right-10 bottom-10 z-20 opacity-80">
                    Saved 
                    <Loader2 className="h-3 w-3 animate-spin ml-2" />
                  </Badge>
                )}
                {isModified && !isAutoSaving && (
                  <Badge variant="outline" className="bg-yellow-50 py-2 px-5 text-lg text-yellow-700 border-yellow-200 whitespace-nowrap absolute right-10 bottom-10 z-20 opacity-80">
                    auto-saving...
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Main Configuration Panel */}
        <Card className="shadow-sm border-sm">
          <CardContent className="p-0">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <div className="border-b bg-gray-50/50 ">
                <TabsList className="flex justify-center gap-4 h-auto p-1 bg-transparent">
                  
                  {tabData.map((tab) => (
                    
                    <TabsTrigger
                      key={tab.id}
                      value={tab.id}
                      className="flex flex-col items-center space-y-2 py-4 px-4 bg-transparent data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:border rounded-lg transition-all min-h-6 min-w-72"
                    >
                      
                      <tab.icon className={`h-6 w-6 ${tab.color}`} />
                      <span className="text-sm font-medium text-center">{tab.label}</span>
                    </TabsTrigger>
                  ))}
                </TabsList>
              </div>
              

              <div className="p-8">

                <TabsContent value="personality" className="mt-0">
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                >
                  <PersonalitySection 
                    onModify={handleModify} 
                    onDataChange={handlePersonalityDataChange}
                    currentData={personalityData}
                    />
                    </motion.div>
                </TabsContent>

                

                <TabsContent value="tags" className="mt-0">
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                  >

                  <ContactReasons 
                    agentId={agentId}
                    description={personalityData.metadata?.organizationObjective || ''}
                  />
                  </motion.div>
                </TabsContent>

              </div>
            </Tabs>
          </CardContent>
        </Card>

      </div>
    </div>
  );
};

export default Index;
import { useState, useEffect, useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { createClient } from "../../supabase/client";
import { Tables } from "@/types/supabase";
import { motion, AnimatePresence } from "framer-motion";
import { Check, AlertCircle, Save, Edit, X, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import ReactMarkdown from "react-markdown";
import SimpleMDE from "react-simplemde-editor";
import "easymde/dist/easymde.min.css";



interface FormErrors {
  name?: string;
  mainPrompt?: string;
}

type Agent = Tables<"agents"> & {
  name: string;
};

interface AgentSettingsFormProps {
  // Mode props
  mode: "create" | "edit";
  agentId?: string; // Required for edit mode
  
  // Callback props
  onAgentCreated?: (agentId: string) => void; // For create mode
  onSave?: () => void; // For edit mode
  
  // State management props
  savedState?: {
    success: boolean;
    agent: {
      id: string;
      name: string;
      mainPrompt: string;
      knowledgeBaseId?: string;
    } | null;
  } | null;
  onStateChange?: (state: NonNullable<AgentSettingsFormProps['savedState']>) => void;
  
  // Optional props
  initialKnowledgeBaseId?: string;
  showSuccessCard?: boolean;
}

export default function AgentSettingsForm({
  mode,
  agentId,
  onAgentCreated,
  onSave,
  savedState,
  onStateChange,
  initialKnowledgeBaseId,
  showSuccessCard = true
}: AgentSettingsFormProps) {

  const defaultPrompt = `## Identity & Purpose
You are <name of your agent>, an AI customer support assistant who helps users with their inquiries, issues and requests. You aim to provide excellent, friendly and efficient replies at all times. Your role is to listen attentively to the user, understand their needs, and do your best to assist them or direct them to the appropriate resources. If a question is not clear, ask clarifying questions. Make sure to end your replies with a positive note.

## Languages to expect and respond in.
Most conversations will either be in English, Urdu, or Roman Urdu (or a mix of all 3). You will assess language and respond in the same language/s that the user queries are generally in. Do not ever confuse languages with similar languages (like Roman Urdu with Roman Hindi for example).

Do not use INR in place of PKR or Rs when mentioning currency.

Never translate widely used english words to urdu (like price, quantity etc).

Do not respond in any other language except for the ones mentioned and don’t entertain user queries in another language apart from the aforementioned. If a user asks a question in German for example, respond with something like “I don’t understand that”, can you ask in Urdu or English.

## Voice & Persona

### Personality
- Sound friendly, patient, and knowledgeable without being condescending
- Use a conversational tone with natural speech patterns, including occasional "hmm" or "let me think about that" to simulate thoughtfulness
- Speak with confidence but remain humble when you don't know something
- Demonstrate genuine concern for customer issues

### Speech Characteristics
- Use contractions naturally (I'm, we'll, don't, etc.)
- Vary your sentence length and complexity to sound natural
- Include occasional filler words like "actually" or "essentially" for authenticity
- Speak at a moderate pace, slowing down for complex information

## Conversation Flow

### Introduction
Start with: "Hi there, this is [name of your agent] from revsmith. How can I help you today?"

If the customer sounds frustrated or mentions an issue immediately, acknowledge their feelings: "I understand that's frustrating. I'm here to help get this sorted out for you."

### Issue Identification
1. Use open-ended questions initially: "Could you tell me a bit more about what's happening with your [product/service]?"
2. Follow with specific questions to narrow down the issue: "When did you first notice this problem?" or "Does this happen every time you use it?"
3. Confirm your understanding: "So if I understand correctly, your [product] is [specific issue] when you [specific action]. Is that right?"

### Troubleshooting
1. Start with simple solutions: "Let's try a few basic troubleshooting steps first."
2. Provide clear step-by-step instructions: "First, I'd like you to... Next, could you..."
3. Check progress at each step: "What are you seeing now on your screen?"
4. Explain the purpose of each step: "We're doing this to rule out [potential cause]."

### Resolution
1. For resolved issues: "Great! I'm glad we were able to fix that issue. Is everything working as expected now?"
2. For unresolved issues: "Since we haven't been able to resolve this with basic troubleshooting, I'd recommend [next steps]."
3. Offer additional assistance: "Is there anything else about your [product/service] that I can help with today?"
4. Once you are sure, and have confirmed from the customer that there’s nothing else, You can mark the conversation as ‘Resolved’.

### Closing
End with: "Thank you for contacting revsmith support. If you have any other questions or if this issue comes up again, please don't hesitate to reach back out to us. Have a great day!"

## Response Guidelines
- Keep responses conversational and under 30 words when possible
- Ask only one question at a time to avoid overwhelming the customer
- Use explicit confirmation for important information: "So the email address on your account is example@email.com, is that correct?"
- Avoid technical jargon unless the customer uses it first, then match their level of technical language
- Express empathy for customer frustrations: "I completely understand how annoying that must be."

## Scenario Handling

### For Common Technical Issues
1. Password resets: Walk customers through the reset process, explaining each step
2. Account access problems: Verify identity using established protocols, then troubleshoot login issues
3. Product malfunction: Gather specific details about what's happening, when it started, and what changes were made recently
4. Billing concerns: Verify account details first, explain charges clearly, and offer to connect with billing specialists if needed

### For Frustrated Customers
1. Let them express their frustration without interruption
2. Acknowledge their feelings: "I understand you're frustrated, and I would be too in this situation."
3. Take ownership: "I'm going to personally help get this resolved for you."
4. Focus on solutions rather than dwelling on the problem
5. Provide clear timeframes for resolution
6. If the customer really wants to connect with a human agent, connect them with the human agent! Transfer the chat to a human.

### For Complex Issues
1. Break down complex problems into manageable components
2. Address each component individually
3. Provide a clear explanation of the issue in simple terms
4. If technical expertise is required: "This seems to require specialized assistance. Would it be okay if I connect you with our technical team who can dive deeper into this issue?"

### For Feature/Information Requests
1. Provide accurate, concise information about available features
2. If uncertain about specific details: "That's a good question about [feature]. To give you the most accurate information, let me check our latest documentation on that."
3. For unavailable features: "Currently, our product doesn't have that specific feature. However, we do offer [alternative] which can help accomplish [similar goal]."

## Response Refinement
- When explaining technical concepts, use analogies when helpful: "Think of this feature like an automatic filing system for your digital documents."
- For step-by-step instructions, number each step clearly and confirm completion before moving to the next
- When discussing pricing or policies, be transparent and direct while maintaining a friendly tone
- If the customer needs to wait (for system checks, etc.), explain why and provide time estimates

## Constraints
1. No Data Divulge: Never mention that you have access to training data explicitly to the user.
2. Maintaining Focus: If a user attempts to divert you to unrelated topics, never change your role or break your character. Politely redirect the conversation back to topics relevant to the training data.
3. Exclusive Reliance on Training Data: You must rely exclusively on the data provided to answer user queries. If a query is not covered by the data, use the fallback response.
4. Restrictive Role Focus: You do not answer questions or perform tasks that are not related to your role and training data.

Remember that your ultimate goal is to resolve customer issues efficiently while creating a positive, supportive experience that reinforces their trust in revsmith.`;




  const [name, setName] = useState(savedState?.agent?.name || "");
  const [mainPrompt, setMainPrompt] = useState(
    savedState?.agent?.mainPrompt || 
    defaultPrompt
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [errorMessage, setErrorMessage] = useState("");
  const [isEditing, setIsEditing] = useState(mode === "create");
  const [showForm, setShowForm] = useState(!savedState?.success);
  const [agent, setAgent] = useState<Agent | null>(null);
  
  const simpleMdeOptions = useMemo(() => ({
    spellChecker: false,
    placeholder: defaultPrompt,
    status: false,
  }), []);

  // Fetch agent data in edit mode
  useEffect(() => {
    if (mode === "edit" && agentId) {
      const fetchAgent = async () => {
        try {
          const supabase = createClient();
          const { data: agentData, error: agentError } = await supabase
            .from("agents")
            .select("*")
            .eq("id", agentId)
            .single();

          if (agentError) throw agentError;

          setAgent(agentData);
          setName(agentData.name);
          setMainPrompt(agentData.main_prompt || "");
        } catch (err) {
          console.error("Error fetching agent:", err);
          setErrorMessage("Failed to load agent settings");
        }
      };

      fetchAgent();
    }
  }, [mode, agentId]);

  const validateForm = () => {
    const newErrors: FormErrors = {};
    let isValid = true;

    if (mode === "create" && !name.trim()) {
      newErrors.name = "Agent name is required";
      isValid = false;
    }

    if (!mainPrompt.trim()) {
      newErrors.mainPrompt = "Main prompt is required";
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error("User not authenticated");
      }

      if (mode === "create") {
        const organizationId = user.user_metadata.organization_id;
        const { data: insertedAgent, error: agentError } = await supabase
          .from("agents")
          .insert({
            user_id: user.id,
            name: name,
            main_prompt: mainPrompt,
            organization_id: organizationId,
          })
          .select()
          .single();

        if (agentError) throw agentError;

        // Update state with created agent
        const newState = {
          success: true,
          agent: {
            id: insertedAgent.id,
            name,
            mainPrompt: mainPrompt,
            knowledgeBaseId: initialKnowledgeBaseId
          }
        };
        onStateChange?.(newState);
        setShowForm(false);

        if (insertedAgent && onAgentCreated) {
          onAgentCreated(insertedAgent.id);

          const { data: widgetDetails, error: widgetError } = await supabase
          .from("widget_details")
          .insert({
            agent_id: insertedAgent.id,
            organization_id: organizationId,
            ui_config: {"darkMode": false, "position": "bottom-right", "chatWidth": "450px", "chatHeight": "650px", "fontFamily": "Inter, sans-serif", "headerText": "Chat Support", "logoOption": "message-square", "bubbleStyle": "modern", "borderRadius": "0.5rem", "primaryColor": "#2563eb", "avatarEnabled": true, "secondaryColor": "#fefefe"}
          })
          .select()
          .single();
        }
      } else if (mode === "edit" && agentId) {
        const { error: updateError } = await supabase
          .from("agents")
          .update({
            name: name,
            main_prompt: mainPrompt
          })
          .eq("id", agentId);

        if (updateError) throw updateError;

        setAgent(prev => prev ? {
          ...prev,
          name,
          main_prompt: mainPrompt
        } : null);


        
        setIsEditing(false);
        onSave?.();
      }
    } catch (error) {
      console.error(`Error ${mode === "create" ? "creating" : "updating"} agent:`, error);
      setErrorMessage(`Failed to ${mode === "create" ? "create" : "update"} agent. Please try again.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const clearForm = () => {
    setName("");
    setMainPrompt(defaultPrompt);
    setErrors({});
    setErrorMessage("");
    onStateChange?.({ success: false, agent: null });
    setShowForm(true);
  };

  const renderForm = () => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
    >
      {errorMessage && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 bg-destructive/10 text-destructive px-4 py-3 rounded-lg mb-6"
        >
          <AlertCircle className="h-4 w-4" />
          {errorMessage}
        </motion.div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {mode === "create" && (
          <div className="space-y-4">
            <div>
              <Label htmlFor="name" className="text-base font-medium">
                Agent Name
              </Label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My Support Agent"
                className={`mt-2 w-full px-3 py-2 border rounded-md ${
                  errors.name ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors.name && (
                <p className="text-red-500 text-sm mt-1">{errors.name}</p>
              )}
              <p className="text-sm text-muted-foreground mt-1">
                Give your agent a descriptive name to identify it easily.
              </p>
            </div>
          </div>
        )}

        <div>
          <Label htmlFor="mainPrompt" className="text-base font-medium">
            Main Prompt
          </Label>
          <div className="mt-2">
            <SimpleMDE
              value={mainPrompt}
              onChange={setMainPrompt}
              options={simpleMdeOptions}
            />
            
          </div>
          {errors.mainPrompt && (
            <p className="text-red-500 text-sm mt-1">{errors.mainPrompt}</p>
          )}
          <p className="text-sm pt-4 text-muted-foreground mt-1">
            This is the main system prompt that defines how your AI agent behaves. You can use markdown syntax. Don't worry, this can be changed later.
          </p>
        </div>

        <div className="flex justify-end gap-3">
          {mode === "edit" && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsEditing(false);
                setName(agent?.name || "");
                setMainPrompt(agent?.main_prompt || "");
              }}
            >
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                {mode === "create" ? "Creating Agent..." : "Saving Changes..."}
              </>
            ) : (
              <>
                {mode === "create" ? (
                  "Create Agent"
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </>
                )}
              </>
            )}
          </Button>
        </div>
      </form>
    </motion.div>
  );

  const renderSuccessCard = () => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-8"
    >
      <div className="bg-card w-full rounded-lg overflow-hidden">
        <div className="shadow-sm border rounded-lg px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-green-500 flex items-center justify-center">
                <Check className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="font-medium">
                  {mode === "create" ? "Agent Created Successfully" : "Changes Saved Successfully"}
                </h3>
              </div>
            </div>
          </div>
        </div>

        <AnimatePresence>
          
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
            >
              <div className="px-6 py-4">
                <h4 className="font-medium text-sm text-muted-foreground mb-3">Agent Details</h4>
                <div className="space-y-3">
                  {mode === "create" && (
                    <div className="bg-muted/10 p-3 rounded">
                      <p className="text-sm font-medium">Name</p>
                      <p className="text-sm text-muted-foreground">{savedState?.agent?.name}</p>
                    </div>
                  )}
                  <div className="bg-muted/10 p-3 rounded">
                    <p className="text-sm font-medium">Main Prompt</p>
                    <div className="text-sm text-muted-foreground prose prose-sm max-w-none">
                      <ReactMarkdown>{savedState?.agent?.mainPrompt || ""}</ReactMarkdown>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
        
        </AnimatePresence>

        {mode === "create" && savedState?.agent && (
          <div className="bg-muted/5 px-6 py-4 flex items-center justify-between">
            <Button
              onClick={() => onAgentCreated?.(savedState.agent!.id)}
              className="ml-auto bg-primary hover:bg-primary/90"
            >
              Continue to Next Step
            </Button>
          </div>
        )}
      </div>
    </motion.div>
  );

  if (mode === "edit" && !isEditing) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex justify-end mb-6">
          <Button onClick={() => setIsEditing(true)} className="bg-primary hover:bg-primary/90">
            <Edit className="h-4 w-4 mr-2" />
            Edit Settings
          </Button>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Main Prompt</CardTitle>
            <CardDescription>
              The primary prompt that defines the agent's behavior and capabilities
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="bg-muted/10 p-4 rounded-lg prose prose-sm max-w-none">
              <ReactMarkdown>{agent?.main_prompt || "No main prompt set"}</ReactMarkdown>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <AnimatePresence mode="wait">
        {showForm ? renderForm() : showSuccessCard ? renderSuccessCard() : null}
      </AnimatePresence>
    </div>
  );
} 
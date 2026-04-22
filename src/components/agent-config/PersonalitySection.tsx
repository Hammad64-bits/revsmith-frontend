import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bot, MessageCircle, Globe,  X, User, ChevronDown, HelpCircle, FileText, Info, Trash2, Pencil } from 'lucide-react';
import ResponseGuidelinesSection from '@/components/agent-config/ResponseGuidelinesSection';
import ComplexIssues from './ComplexIssues';
import ResolutionSection from './ResolutionSection';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { PersonalityData } from '@/types/agent-config';



interface PersonalitySectionProps {
  onModify: () => void;
  onDataChange: (data: PersonalityData) => void;
  currentData?: PersonalityData;
}

export function PersonalitySection({ onModify, onDataChange, currentData }: PersonalitySectionProps) {

  // Function to determine emojiUsage from emoji text
  const getEmojiUsageFromText = (emojiText: string) => {
    if (emojiText.toLowerCase().includes('never') || emojiText.toLowerCase().includes('don\'t use')) {
      return 'never';
    } else if (emojiText.toLowerCase().includes('appropriate') || emojiText.toLowerCase().includes('when suitable')) {
      return 'allowed';
    } else {
      return 'avoid'; // default
    }
  };

  // Bot identity components - using metadata directly from backend
  const [agentName, setAgentName] = useState(currentData?.metadata?.agentName || 'Smith');
  const [organization, setOrganization] = useState(currentData?.metadata?.organization || 'RevSmith');
  const [gender, setGender] = useState(currentData?.metadata?.gender || 'Male');
  const [additionalIdentity, setAdditionalIdentity] = useState(currentData?.metadata?.additionalIdentity || "You are an experienced customer support agent, very knowledgable about the organization and it's policies and are adept at addressing customer queries and resolving customer issues.");
  const [organizationObjective, setOrganizationObjective] = useState(currentData?.metadata?.organizationObjective || "RevSmith is the home of AI support agents that actually do the work—editing orders, issuing refunds, checking delivery status, and more—across chat, email, and voice, in any language or format.\n They don’t just reply—they understand, decide, and take real actions faster and cheaper than human teams, 24/7, without burnout.");

  // Combined identity and objectives
  const [identity, setIdentity] = useState(currentData?.identity || `You are Alex, a professional customer support assistant working for TechCorp Solutions.`);
  const [objective, setObjective] = useState(currentData?.objective || `Your primary goal is to resolve customer issues and answer their queries as accurately and efficiently as possible. If the customer’s question has been fully addressed and the issue is resolved, politely close the conversation. Always aim for clear, helpful, and complete responses that minimize back-and-forth.`);

    // Default tone
  const defaultTone = { 
    heading: "Professional and Polite", 
    definition: "You must maintain a calm, respectful, and professional tone at all times — even when the user does not. Use formal, precise language. Avoid contractions and casual phrasing. Do not use filler words or apologies unless the situation requires it. Be brief, not robotic." 
  };
  
  // Single tone object and editing state
  const [tone, setTone] = useState(currentData?.tone || defaultTone);
  const [isEditingTone, setIsEditingTone] = useState(false);
  const [hasCustomTone, setHasCustomTone] = useState(false);
  
  // Current tone being edited
  const [editToneHeading, setEditToneHeading] = useState('');
  const [editToneDefinition, setEditToneDefinition] = useState('');

  // Other states (keeping as they were)
  const [understandsLanguages, setUnderstandsLanguages] = useState(currentData?.language?.understand || ['All Languages']);
  const [respondsLanguages, setRespondsLanguages] = useState(currentData?.language?.respond || ['All Languages']);
  const [emojiUsage, setEmojiUsage] = useState(getEmojiUsageFromText(currentData?.emoji || 'Never'));
  const [emojiInstructions, setEmojiInstructions] = useState(currentData?.emoji || 'Use emojis when appropriate to make conversations more engaging');

  // Custom prompts
  const [customEmojiPrompt, setCustomEmojiPrompt] = useState(currentData?.customEmojiPrompt || '');
  const [customLanguagePrompt, setCustomLanguagePrompt] = useState(currentData?.customLanguagePrompt || '');
  // Language dropdown states for understands
  const [understandsLanguageSearch, setUnderstandsLanguageSearch] = useState('');
  const [isUnderstandsLanguageDropdownOpen, setIsUnderstandsLanguageDropdownOpen] = useState(false);

  // Language dropdown states for responds
  const [respondsLanguageSearch, setRespondsLanguageSearch] = useState('');
  const [isRespondsLanguageDropdownOpen, setIsRespondsLanguageDropdownOpen] = useState(false);

  // Response guidelines state
  const [responseGuidelines, setResponseGuidelines] = useState(currentData?.response || [
    "Keep responses under 35 words unless additional context is absolutely necessary to resolve the issue.",
    "Prioritize complete, single-message resolutions over multiple fragmented replies.",
    "Ask only one question per message.",
    "Confirm critical information explicitly (e.g., phone number, email, order ID) before performing actions.",
    "Never assume user consent — always verify before changes like cancellations, address edits, or refunds.",
    "Do not translate common terms like 'price', 'brand', or 'quantity' — retain them in English for clarity.",
    "Use formal tone with structured sentences. Do not use slang, contractions, or casual phrasing.",
    "Avoid robotic phrasing — sound clear, human, and confident without being overly friendly.",
    "You Generally Reply in English (US), but once you've identified that the user is conversing in a different language, you should start replying in that language. Do speak colloquially, no matter what language you are speaking in."
  ]);
  const [complexIssues, setComplexIssues] = useState(currentData?.complex || [
    "When handling multi-step requests (e.g., order edits, cancellations), confirm each step before proceeding.",
    "If the query involves external system downtime or technical outage, acknowledge it clearly and provide next steps.",
    "If multiple parties are involved (e.g., third-party courier or payment gateway), explain their role and handoff if needed.",
    "Use discretion when the user asks for exceptions to policy — never promise anything beyond scope. Escalate when needed."
  ]);
  const [resolutionSteps, setResolutionSteps] = useState(currentData?.resolution || ["Once confirmed that no other help is needed, mark the conversation as 'Resolved'."]);

  const availableLanguages = [
    { value: 'english', label: 'English' },
    { value: 'spanish', label: 'Spanish' },
    { value: 'french', label: 'French' },
    { value: 'german', label: 'German' },
    { value: 'italian', label: 'Italian' },
    { value: 'portuguese', label: 'Portuguese' },
    { value: 'chinese', label: 'Chinese' },
    { value: 'japanese', label: 'Japanese' }
  ];

  const filteredUnderstandsLanguages = availableLanguages.filter(lang =>
    lang.label.toLowerCase().includes(understandsLanguageSearch.toLowerCase()) &&
    !understandsLanguages.includes(lang.value)
  );

  const filteredRespondsLanguages = availableLanguages.filter(lang =>
    lang.label.toLowerCase().includes(respondsLanguageSearch.toLowerCase()) &&
    !respondsLanguages.includes(lang.value)
  );

  const handleChange = useCallback((callback: (value: string) => void) => (value: string) => {
    callback(value);
    onModify();
  }, [onModify]);

  // Create individual memoized handlers
  const handleEmojiUsageChange = useCallback((value: string) => {
    setEmojiUsage(value);
    
    // Update emoji instructions based on selection
    let newEmojiInstructions = '';
    switch (value) {
      case 'avoid':
        newEmojiInstructions = 'Avoid emojis unless the customer uses them first';
        break;
      case 'allowed':
        newEmojiInstructions = 'Use emojis when appropriate to make conversations more engaging';
        break;
      case 'never':
        newEmojiInstructions = 'Never use emojis in responses';
        break;
      default:
        newEmojiInstructions = 'Avoid emojis unless the customer uses them first';
    }
    
    setEmojiInstructions(newEmojiInstructions);
    onModify();
  }, [onModify]);

  const handleIdentityChange = useCallback((value: string) => {
    setIdentity(value);
    onModify();
  }, [onModify]);

  const handleObjectiveChange = useCallback((value: string) => {
    setObjective(value);
    onModify();
  }, [onModify]);

  const handleEmojiInstructionsChange = useCallback((value: string) => {
    setEmojiInstructions(value);
    onModify();
  }, [onModify]);

  // Handlers for identity components
  const handleAgentNameChange = useCallback((value: string) => {
    setAgentName(value);
    updateIdentity(value, organization, gender, additionalIdentity);
  }, [organization, gender, additionalIdentity]);

  const handleOrganizationChange = useCallback((value: string) => {
    setOrganization(value);
    updateIdentity(agentName, value, gender, additionalIdentity);
  }, [agentName, gender, additionalIdentity]);

  const handleGenderChange = useCallback((value: string) => {
    setGender(value);
    updateIdentity(agentName, organization, value, additionalIdentity);
  }, [agentName, organization, additionalIdentity]);

  const handleAdditionalIdentityChange = useCallback((value: string) => {
    setAdditionalIdentity(value);
    updateIdentity(agentName, organization, gender, value);
  }, [agentName, organization, gender]);

  const handleOrganizationObjectiveChange = useCallback((value: string) => {
    setOrganizationObjective(value);
    updateIdentity(agentName, organization, gender, additionalIdentity);
  }, [agentName, organization, gender, additionalIdentity]);

  const updateIdentity = useCallback((name: string, org: string, gend: string, additional: string) => {
    const genderText = gend === 'male' ? 'His' : gend === 'female' ? 'Her' : 'Their';
    const structuredSentence = `You are ${name}, working for the organization ${org}. Your gender is ${gend}.`;
    const fullIdentity = additional ? `${structuredSentence} ${additional}` : structuredSentence;
    setIdentity(fullIdentity);
    onModify();
  }, [onModify]);

  // Tone handlers
  const startEditingTone = useCallback(() => {
    setEditToneHeading(tone.heading);
    setEditToneDefinition(tone.definition);
    setIsEditingTone(true);
  }, [tone]);

  const saveTone = useCallback(() => {
    if (editToneHeading.trim() && editToneDefinition.trim()) {
      const newTone = { heading: editToneHeading.trim(), definition: editToneDefinition.trim() };
      setTone(newTone);
      setHasCustomTone(true);
      setIsEditingTone(false);
      onModify();
    }
  }, [editToneHeading, editToneDefinition, onModify]);

  const cancelEditingTone = useCallback(() => {
    setIsEditingTone(false);
    setEditToneHeading('');
    setEditToneDefinition('');
  }, []);

  const resetToDefaultTone = useCallback(() => {
    setTone(defaultTone);
    setHasCustomTone(false);
    setIsEditingTone(false);
    onModify();
  }, [defaultTone, onModify]);

  const handleResponseGuidelinesChange = (data: string[]) => {
    setResponseGuidelines(data);
    onModify();
  };

  const handleComplexIssuesChange = (data: string[]) => {
    setComplexIssues(data);
    onModify();
  };

  const handleResolutionStepsChange = (data: string[]) => {
    setResolutionSteps(data);
    onModify();
  };

  const addUnderstandsLanguage = (languageValue: string) => {
    if (!understandsLanguages.includes(languageValue)) {
      setUnderstandsLanguages((prev: string[]) => [...prev, languageValue]);
      onModify();
    }
    setUnderstandsLanguageSearch('');
    setIsUnderstandsLanguageDropdownOpen(false);
  };

  const removeUnderstandsLanguage = (languageValue: string) => {
    setUnderstandsLanguages((prev: string[]) => prev.filter((lang: string) => lang !== languageValue));
    onModify();
  };

  const addRespondsLanguage = (languageValue: string) => {
    if (!respondsLanguages.includes(languageValue)) {
      setRespondsLanguages((prev: string[]) => [...prev, languageValue]);
      onModify();
    }
    setRespondsLanguageSearch('');
    setIsRespondsLanguageDropdownOpen(false);
  };

  const removeRespondsLanguage = (languageValue: string) => {
    setRespondsLanguages((prev: string[]) => prev.filter((lang: string) => lang !== languageValue));
    onModify();
  };

  const handleUnderstandsLanguageKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredUnderstandsLanguages.length > 0) {
        // Add the first filtered language
        addUnderstandsLanguage(filteredUnderstandsLanguages[0].value);
      } else if (understandsLanguageSearch.trim()) {
        // Add custom language if no matches found but user typed something
        const customLang = understandsLanguageSearch.trim().toLowerCase().replace(/\s+/g, '-');
        addUnderstandsLanguage(customLang);
      }
    }
  };

  const handleRespondsLanguageKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredRespondsLanguages.length > 0) {
        // Add the first filtered language
        addRespondsLanguage(filteredRespondsLanguages[0].value);
      } else if (respondsLanguageSearch.trim()) {
        // Add custom language if no matches found but user typed something
        const customLang = respondsLanguageSearch.trim().toLowerCase().replace(/\s+/g, '-');
        addRespondsLanguage(customLang);
      }
    }
  };

  const handleCustomPromptChange = (type: 'emoji' | 'language', value: string) => {
    if (type === 'emoji') setCustomEmojiPrompt(value);
    else if (type === 'language') setCustomLanguagePrompt(value);
    onModify();
  };

  // Initialize component state from currentData only once
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    if (currentData && !isInitialized) {
      setIdentity(currentData.identity || `You are Alex, a professional customer support assistant working for TechCorp Solutions.`);
      setObjective(currentData.objective || `You have 5+ years of experience in technical support and customer service. You are knowledgeable about our products, services, and company policies. Your goal is to provide helpful, accurate, and timely assistance to customers while maintaining a professional and friendly demeanor.`);
      setTone(currentData.tone || defaultTone);
      setHasCustomTone(!!currentData.tone);
      setUnderstandsLanguages(currentData.language?.understand || ['English']);
      setRespondsLanguages(currentData.language?.respond || ['English']);
      // Derive emoji usage from existing emoji field content
      const emojiText = currentData.emoji || 'Use emojis when appropriate to make conversations more engaging';
      setEmojiInstructions(emojiText);
      setEmojiUsage(getEmojiUsageFromText(emojiText));
      setCustomEmojiPrompt(currentData.customEmojiPrompt || '');
      setCustomLanguagePrompt(currentData.customLanguagePrompt || '');
      setResponseGuidelines(currentData.response || []);
      setComplexIssues(currentData.complex || []);
      setResolutionSteps(currentData.resolution || []);
      
      // Use metadata directly - no parsing needed!
      if (currentData.metadata) {
        setAgentName(currentData.metadata.agentName || 'Alex');
        setOrganization(currentData.metadata.organization || 'TechCorp Solutions');
        setGender(currentData.metadata.gender || 'male');
        setAdditionalIdentity(currentData.metadata.additionalIdentity || 'You have 5+ years of experience in technical support and customer service.');
      } else {
        setAgentName('Alex');
        setOrganization('TechCorp Solutions');
        setGender('male');
        setAdditionalIdentity('You have 5+ years of experience in technical support and customer service.');
      }
      
      setIsInitialized(true);
    }
  }, [currentData, isInitialized]);

  // Send data to parent only when state actually changes (not during initialization)
  useEffect(() => {
    if (isInitialized) {
      onDataChange({
        identity,
        objective,
        tone: tone,
        emoji: emojiInstructions,
        language: {
          understand: understandsLanguages,
          respond: respondsLanguages
        },
        response: responseGuidelines,
        complex: complexIssues,
        resolution: resolutionSteps,
        // Metadata object with all identity components
        metadata: {
          agentName,
          organization,
          gender,
          additionalIdentity,
          organizationObjective
        },
        // Keep some legacy fields for compatibility
        emojiUsage,
        customEmojiPrompt,
        customLanguagePrompt
      });
    }
  }, [isInitialized, identity, objective, tone, emojiInstructions, understandsLanguages, respondsLanguages, responseGuidelines, complexIssues, resolutionSteps, agentName, organization, gender, additionalIdentity, emojiUsage, customEmojiPrompt, customLanguagePrompt, organizationObjective]);

  const url = window.location.href;
  return (
    <div className="space-y-6">
      {!url.includes('chatbot-builder') && (
      <div className="text-center">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Personality & Response Style</h2>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Set up your AI assistant's identity and how it communicates with customers
        </p>
      </div>
      )}
      <div className="grid gap-6 md:grid-cols-2 max-w-5xl mx-auto">
        {/* Bot Identity */}
        <Card className="border-sm hover:border-blue-200 transition-colors md:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="h-5 w-5 text-blue-500" />
              Agent Identity & Background
            </CardTitle>
            <CardDescription>Define who your assistant is, their role, experience, and purpose</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex items-center gap-2">

                <Label htmlFor="bot-identity" className="text-base font-medium">Agent Identity</Label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-4 w-4" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-white text-gray-900 max-w-44 text-center shadow-lg">
                      <p className="text-xxs text-gray-500 ">This detailed prompt will be used to establish your agent's identity, role, and purpose. Include name, company, experience, and responsibilities.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm">
                  <span>You are</span>
                  <Input
                    type="text"
                    value={agentName}
                    onChange={(e) => handleAgentNameChange(e.target.value)}
                    placeholder="Agent name"
                    className="w-32 h-8 text-sm"
                  />
                  <span>, working for the organization</span>
                  <Input
                    type="text"
                    value={organization}
                    onChange={(e) => handleOrganizationChange(e.target.value)}
                    placeholder="Organization name"
                    className="w-40 h-8 text-sm"
                  />
                  <span>. Your gender is</span>
                  <Select value={gender} onValueChange={handleGenderChange}>
                    <SelectTrigger className="w-24 h-8 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="neutral">Neutral</SelectItem>
                    </SelectContent>
                  </Select>
                  <span>.</span>
                </div>

                <div>
                
                  <Textarea
                    id="additional-identity"
                    value={additionalIdentity}
                    onChange={(e) => handleAdditionalIdentityChange(e.target.value)}
                    placeholder="Add any additional background, experience, role details, or goals..."
                    className="mt-2 min-h-[80px] text-sm"
                    rows={3}
                  />
                </div>
                <div>
                <div className="flex items-center gap-2 text-sm">
                  <span>What does</span>
                  <span className="font-bold">{organization ? organization : 'your organization'}</span>
                  <span>do?</span>
                </div>
                <div>
                  <Textarea
                    id="organization-objective"
                    value={organizationObjective}
                    onChange={(e) => handleOrganizationObjectiveChange(e.target.value)}
                    
                    placeholder="Add any additional background, experience, role details, or goals..."
                    className="mt-2 min-h-[80px] text-sm"
                    rows={3}
                  />
                </div>
                </div>
              </div>

            </div>
            <div>
              <div className="flex items-center gap-2">
                <Label htmlFor="agent-objective" className="text-base font-medium">Objective</Label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-4 w-4" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-white text-gray-900 max-w-44 text-center shadow-lg">
                      <p className="text-xxs text-gray-500">
                        This detailed prompt will be used to establish your agent's goals.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <Textarea
                id="agent-objective"
                value={objective}
                onChange={(e) => handleObjectiveChange(e.target.value)}
                placeholder="Your goal is to provide helpful, accurate, and timely assistance to customers while maintaining a professional and friendly demeanor."
                className="mt-2 min-h-[120px] text-sm"
                rows={4}
              />

            </div>
          </CardContent>
        </Card>
        {/* Communication Tone */}
        <Card className="border-sm hover:border-purple-200 transition-colors">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-purple-500" />
              Communication Tone
            </CardTitle>
            <CardDescription>How formal or casual should responses be?</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Tone Display and Editing */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-3">
                <Label className="text-base font-medium">Communication Tone</Label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-4 w-4" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-white text-gray-900 max-w-44 text-center shadow-lg">
                      <p className="text-xxs text-gray-500">Set the tone and style for your agent's communication.</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>

              {!isEditingTone ? (
                /* Display current tone */
                <Card className={`p-2 border-l-4 ${hasCustomTone ? 'border-l-purple-500' : 'border-l-gray-400'}`}>
                  <div className="flex-col">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium text-sm truncate max-w-[200px]">{tone.heading}</h4>
                        {!hasCustomTone && <Badge variant="secondary" className="text-xs">Default</Badge>}
                      </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={startEditingTone}
                        className="h-6 w-6 p-0 text-purple-500 hover:text-purple-700"
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                      {hasCustomTone && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={resetToDefaultTone}
                          className="h-6 w-6 p-0 text-gray-500 hover:text-gray-700"
                          title="Reset to default"
                        >
                          <X className="h-3 w-3 text-gray-500 hover:text-gray-700" />
                        </Button>
                      )}
                    </div>
                    </div>
                      <p className="text-xs text-gray-600 mt-1 truncate max-w-[350px]">{tone.definition}</p>
                  </div>
                </Card>
              ) : (
                /* Edit tone inputs */
                <div className="space-y-3 border rounded-lg p-4 bg-gray-50">
                  <div>
                    <Label htmlFor="edit-tone-heading" className="text-sm font-medium">Tone Heading</Label>
                    <Input
                      id="edit-tone-heading"
                      value={editToneHeading}
                      onChange={(e) => setEditToneHeading(e.target.value)}
                      placeholder="Professional and Polite"
                      className="mt-2 text-sm"
                    />
                  </div>
                  <div>
                    <Label htmlFor="edit-tone-definition" className="text-sm font-medium">Tone Definition</Label>
                    <Textarea
                      id="edit-tone-definition"
                      value={editToneDefinition}
                      onChange={(e) => setEditToneDefinition(e.target.value)}
                      placeholder="You must be professional and formal. Use precise language and avoid slang or contractions."
                      className="mt-2 text-sm"
                      rows={3}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={saveTone}
                      disabled={!editToneHeading.trim() || !editToneDefinition.trim()}
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      Save
                    </Button>
                    <Button
                      onClick={cancelEditingTone}
                      variant="outline"
                      size="sm"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 mb-3">
              <Label className="text-base font-medium">Emoji Usage</Label>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4" />
                  </TooltipTrigger>
                  <TooltipContent className="bg-white text-gray-900 max-w-44 text-center shadow-lg">
                    <p className="text-xxs text-gray-500 ">
                      Emojis can make your responses more engaging and human.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <RadioGroup value={emojiUsage} onValueChange={handleEmojiUsageChange} className="space-y-3">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="avoid" id="avoid" />
                <Label htmlFor="avoid">Avoid unless customer uses them first</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="allowed" id="allowed" />
                <Label htmlFor="allowed">Use emojis when appropriate</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="never" id="never" />
                <Label htmlFor="never">Never use emojis</Label>
              </div>
            </RadioGroup>
          </CardContent>
        </Card>

        {/* Languages - Combined Card */}
        <Card className="border-sm hover:border-green-200 transition-colors col-span-1">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Globe className="h-5 w-5 text-green-500" />
              Language Settings
            </CardTitle>
            <CardDescription>Configure what languages your AI can understand and respond in</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Languages the AI Understands */}
            <div>
              <div className="flex items-center gap-2 mb-3 ">

                <Label className="text-base font-medium block">Languages the AI Understands</Label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-4 w-4" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-white text-gray-900 max-w-44 text-center shadow-lg">
                      <p className="text-xxs text-gray-500 ">
                        Languages your AI can understand when customers write to it. You can select from predefined languages or add custom ones.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>

              <div className="space-y-3">
                {/* Selected language chips */}
                <div className="flex flex-wrap gap-2 min-h-[2rem]">
                  {understandsLanguages.map((langValue: string) => {
                    const predefinedLang = availableLanguages.find(l => l.value === langValue);
                    const langLabel = predefinedLang?.label ||
                      // Format custom language: "hindi-urdu" -> "Hindi Urdu"
                      langValue.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
                    return (
                      <Badge key={langValue} variant="secondary" className="flex items-center gap-1">
                        {langLabel}
                        {!predefinedLang && <span className="text-xs opacity-70">(custom)</span>}
                        <X
                          className="h-3 w-3 cursor-pointer hover:text-red-500"
                          onClick={() => removeUnderstandsLanguage(langValue)}
                        />
                      </Badge>
                    );
                  })}
                </div>

                {/* Input and dropdown for adding languages */}
                <div className="relative">
                  <Input
                    placeholder="Search or type custom language (e.g., Hindi, Urdu)..."
                    value={understandsLanguageSearch}
                    onChange={(e) => {
                      setUnderstandsLanguageSearch(e.target.value);
                      // Only open dropdown when user starts typing, close when empty
                      if (e.target.value.trim()) {
                        setIsUnderstandsLanguageDropdownOpen(true);
                      } else {
                        setIsUnderstandsLanguageDropdownOpen(false);
                      }
                    }}
                    onKeyDown={handleUnderstandsLanguageKeyPress}
                    onFocus={() => {
                      // Only open dropdown if user has already typed something
                      if (understandsLanguageSearch.trim()) {
                        setIsUnderstandsLanguageDropdownOpen(true);
                      }
                    }}
                    onBlur={() => {
                      // Close dropdown when input loses focus, but with a delay to allow clicking on dropdown items
                      setTimeout(() => {
                        setIsUnderstandsLanguageDropdownOpen(false);
                      }, 150);
                    }}
                    className="pr-8"
                  />
                  <ChevronDown
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 cursor-pointer hover:text-gray-600"
                    onClick={() => setIsUnderstandsLanguageDropdownOpen(!isUnderstandsLanguageDropdownOpen)}
                  />

                  {/* Manual dropdown */}
                  {isUnderstandsLanguageDropdownOpen && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border shadow-lg z-50 rounded-md">
                      {filteredUnderstandsLanguages.length > 0 ? (
                        <div className="max-h-48 overflow-y-auto">
                          {filteredUnderstandsLanguages.map((lang) => (
                            <div
                              key={lang.value}
                              className="px-3 py-2 text-sm cursor-pointer hover:bg-gray-100 transition-colors"
                              onClick={() => addUnderstandsLanguage(lang.value)}
                            >
                              {lang.label}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div>
                          {understandsLanguageSearch.trim() ? (
                            <div
                              className="px-3 py-2 text-sm cursor-pointer hover:bg-gray-100 transition-colors border-b"
                              onClick={() => {
                                const customLang = understandsLanguageSearch.trim().toLowerCase().replace(/\s+/g, '-');
                                addUnderstandsLanguage(customLang);
                              }}
                            >
                              <span className="text-blue-600">+ Add "{understandsLanguageSearch}" as custom language</span>
                            </div>
                          ) : null}
                          <div className="px-3 py-2 text-sm text-gray-500">
                            {understandsLanguageSearch ? 'Press Enter or click above to add custom language' : 'All languages selected'}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>


            </div>

            {/* Divider */}
            <div className="border-t pt-4">
              {/* Languages the AI Responds */}
              <div className="flex items-center gap-2 mb-3 ">

                <Label className="text-base font-medium block">Languages the AI Responds</Label>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="h-4 w-4" />
                    </TooltipTrigger>
                    <TooltipContent className="bg-white text-gray-900 max-w-44 text-center shadow-lg">
                      <p className="text-xxs text-gray-500 ">
                        Languages your AI can use when responding to customers. You can select from predefined languages or add custom ones.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>

              <div className="space-y-3">
                {/* Selected language chips */}
                <div className="flex flex-wrap gap-2 min-h-[2rem]">
                  {respondsLanguages.map((langValue: string) => {
                    const predefinedLang = availableLanguages.find(l => l.value === langValue);
                    const langLabel = predefinedLang?.label ||
                      // Format custom language: "hindi-urdu" -> "Hindi Urdu"
                      langValue.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
                    return (
                      <Badge key={langValue} variant="secondary" className="flex items-center gap-1">
                        {langLabel}
                        {!predefinedLang && <span className="text-xs opacity-70">(custom)</span>}
                        <X
                          className="h-3 w-3 cursor-pointer hover:text-red-500"
                          onClick={() => removeRespondsLanguage(langValue)}
                        />
                      </Badge>
                    );
                  })}
                </div>

                {/* Input and dropdown for adding languages */}
                <div className="relative">
                  <Input
                    placeholder="Search or type custom language (e.g., Hindi, Prompt Urdu)..."
                    value={respondsLanguageSearch}
                    onChange={(e) => {
                      setRespondsLanguageSearch(e.target.value);
                      // Only open dropdown when user starts typing, close when empty
                      if (e.target.value.trim()) {
                        setIsRespondsLanguageDropdownOpen(true);
                      } else {
                        setIsRespondsLanguageDropdownOpen(false);
                      }
                    }}
                    onKeyDown={handleRespondsLanguageKeyPress}
                    onFocus={() => {
                      // Only open dropdown if user has already typed something
                      if (respondsLanguageSearch.trim()) {
                        setIsRespondsLanguageDropdownOpen(true);
                      }
                    }}
                    onBlur={() => {
                      // Close dropdown when input loses focus, but with a delay to allow clicking on dropdown items
                      setTimeout(() => {
                        setIsRespondsLanguageDropdownOpen(false);
                      }, 150);
                    }}
                    className="pr-8"
                  />
                  <ChevronDown
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 cursor-pointer hover:text-gray-600"
                    onClick={() => setIsRespondsLanguageDropdownOpen(!isRespondsLanguageDropdownOpen)}
                  />

                  {/* Manual dropdown */}
                  {isRespondsLanguageDropdownOpen && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border shadow-lg z-50 rounded-md">
                      {filteredRespondsLanguages.length > 0 ? (
                        <div className="max-h-48 overflow-y-auto">
                          {filteredRespondsLanguages.map((lang) => (
                            <div
                              key={lang.value}
                              className="px-3 py-2 text-sm cursor-pointer hover:bg-gray-100 transition-colors"
                              onClick={() => addRespondsLanguage(lang.value)}
                            >
                              {lang.label}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div>
                          {respondsLanguageSearch.trim() ? (
                            <div
                              className="px-3 py-2 text-sm cursor-pointer hover:bg-gray-100 transition-colors border-b"
                              onClick={() => {
                                const customLang = respondsLanguageSearch.trim().toLowerCase().replace(/\s+/g, '-');
                                addRespondsLanguage(customLang);
                              }}
                            >
                              <span className="text-blue-600">+ Add "{respondsLanguageSearch}" as custom language</span>
                            </div>
                          ) : null}
                          <div className="px-3 py-2 text-sm text-gray-500">
                            {respondsLanguageSearch ? 'Press Enter or click above to add custom language' : 'All languages selected'}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>


            </div>
          </CardContent>
        </Card>



        {/* Response Guidelines */}
        <Card className="border-sm hover:border-blue-200 transition-colors col-span-full">
          <CardContent className="p-0 m-0">
            <ResponseGuidelinesSection
              data={responseGuidelines}
              onChange={handleResponseGuidelinesChange}
            />
          </CardContent>
        </Card>
        {/* Complex Issues */}
        <Card className="border-sm hover:border-gray-200 transition-colors col-span-full">
          <CardContent className="p-0 m-0">
            <ComplexIssues
              data={complexIssues}
              onChange={handleComplexIssuesChange}
            />
          </CardContent>
        </Card>

        {/* Closing Behavior Guidelines */}
        <Card className="border-sm hover:border-red-200 transition-colors col-span-full">
          <CardContent className="p-0 m-0">
            <ResolutionSection
              data={resolutionSteps}
              onChange={handleResolutionStepsChange}
            />
          </CardContent>
        </Card>

      </div>



    </div>
  );
}
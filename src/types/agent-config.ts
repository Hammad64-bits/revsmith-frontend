export interface Step {
  condition: string;
  action: string;
  instruction?: string;
}

export interface Scenario {
  id: string;
  name: string;
  trigger: string;
  steps: Step[];
}

export interface TonePair {
  heading: string;
  definition: string;
}

export interface PersonalityData {
  identity: string;
  objective: string;
//   tone: TonePair[];
tone: {
    heading: string;
    definition: string;
  };
  emoji: string;
  language: {
    understand: string[];
    respond: string[];
  };
  response: string[];
  complex: string[];
  resolution: string[];
  // UI state and custom prompts
  emojiUsage?: string;
  customEmojiPrompt?: string;
  customLanguagePrompt?: string;
  metadata?: {
    agentName?: string;
    organization?: string;
    gender?: string;
    additionalIdentity?: string;
    organizationObjective?: string;
   
  };
}  
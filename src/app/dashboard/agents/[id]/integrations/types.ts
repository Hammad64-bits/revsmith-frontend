export interface Tool {
  id: string;
  name: string;
  description: string;
  api: string;
  request_type: string;
  headers?: { key: string; value: string }[];
  body_attributes?: { key: string; value: string }[];
  query_params?: { key: string; value: string }[];
  parameters?: {
    type: "object";
    properties: Record<string, {
      type: string;
      description: string;
      enum?: string[];
    }>;
    required?: string[];
  };
  sample_json?: string | null;
  expected_output?: any | null;
  test_response?: string | any | null;
}

export interface IntegrationAction {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  category: 'read' | 'write' | 'notify' | 'sync';
  integrationActionId?: number; // For saved actions that can be deleted
  actionId?: number; // For unsaved actions that can be saved
}

export interface Integration {
  id: string;
  name: string;
  description: string;
  icon: string;
  logo?: string; // Optional image logo path
  color: string;
  enabled: boolean;
  category: 'ecommerce' | 'scheduling' | 'support' | 'communication' | 'analytics' | 'custom';
  actions: IntegrationAction[];
  isLoading?: boolean;
  onConnect?: () => void;
  onDisconnect?: () => void;
  isAvailable?: boolean;
  integrationId?: number; // Database integration ID for this agent+app combination
  showConfigure?: boolean; // Flag to show configure button in modal
  // New properties for lazy loading
  actionsLoaded?: boolean; // Whether actions have been fetched yet
  isLoadingActions?: boolean; // Whether actions are currently being fetched
}

export interface CustomAPIIntegration {
  id: string;
  name: string;
  description: string;
  endpoint: string;
  enabled: boolean;
  actions: IntegrationAction[];
} 
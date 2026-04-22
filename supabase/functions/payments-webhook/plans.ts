// Define feature types and their default values
export interface FeatureLimits {
  agents: number;
  conversations: number;
  actions: number;
  users: number;
}

// Define feature reset configuration
export interface FeatureResetConfig {
  agents: boolean;
  conversations: boolean;
  actions: boolean;
  users: boolean;
}

// Define a subscription plan
export interface SubscriptionPlan {
  id: string;                    // Stripe product ID
  name: string;                  // Plan name
  features: FeatureLimits;       // Feature limits for this plan
  resetConfig: FeatureResetConfig; // Reset configuration for features
}

// Helper to parse feature data from metadata (handles stringified JSON from Stripe)
function parseFeatureData(metadata: Record<string, any>, featureKey: string): any {
  let featureData = metadata[featureKey];
  if (!featureData) return null;
  if (typeof featureData === 'string') {
    try {
      featureData = JSON.parse(featureData);
    } catch {
      return null;
    }
  }
  return featureData;
}

// Helper function to parse feature limits from metadata
export function parseFeatureLimitsFromMetadata(metadata: Record<string, any>): FeatureLimits {
  const defaultLimits = getDefaultFeatureLimits();
  
  if (!metadata) return defaultLimits;

  const parseFeatureCount = (featureKey: string): number => {
    const featureData = parseFeatureData(metadata, featureKey);
    if (!featureData) return defaultLimits[featureKey as keyof FeatureLimits];
    
    try {
      if (typeof featureData === 'object' && 'count' in featureData) {
        return parseInt(featureData.count) || defaultLimits[featureKey as keyof FeatureLimits];
      }
      return defaultLimits[featureKey as keyof FeatureLimits];
    } catch (error) {
      console.error(`Error parsing ${featureKey} count:`, error);
      return defaultLimits[featureKey as keyof FeatureLimits];
    }
  };

  return {
    agents: parseFeatureCount('agents'),
    conversations: parseFeatureCount('conversations'),
    actions: parseFeatureCount('actions'),
    users: parseFeatureCount('users')
  };
}

// Helper function to parse reset configuration from metadata
export function parseResetConfigFromMetadata(metadata: Record<string, any>): FeatureResetConfig {
  const defaultConfig = {
    agents: false,
    conversations: false,
    actions: false,
    users: false
  };

  if (!metadata) return defaultConfig;

  const parseResetFlag = (featureKey: string): boolean => {
    const featureData = parseFeatureData(metadata, featureKey);
    if (!featureData || typeof featureData !== 'object') return defaultConfig[featureKey as keyof FeatureResetConfig];
    
    try {
      return !!featureData.reset_each_month;
    } catch (error) {
      console.error(`Error parsing ${featureKey} reset flag:`, error);
      return defaultConfig[featureKey as keyof FeatureResetConfig];
    }
  };

  return {
    agents: parseResetFlag('agents'),
    conversations: parseResetFlag('conversations'),
    actions: parseResetFlag('actions'),
    users: parseResetFlag('users')
  };
}

// Helper function to get plan by product ID
export function getPlanByProductId(productId: string, metadata?: Record<string, any>): SubscriptionPlan {
  if (!metadata) {
    return {
      id: productId,
      name: 'Unknown Plan',
      features: getDefaultFeatureLimits(),
      resetConfig: {
        agents: false,
        conversations: false,
        actions: false,
        users: false
      }
    };
  }

  return {
    id: productId,
    name: metadata.name || 'Custom Plan',
    features: parseFeatureLimitsFromMetadata(metadata),
    resetConfig: parseResetConfigFromMetadata(metadata)
  };
}

// Helper function to get default feature limits
export function getDefaultFeatureLimits(): FeatureLimits {
  return {
    agents: 0,
    conversations: 0,
    actions: 0,
    users: 0
  };
}

// Helper function to get feature limits for a plan
export function getFeatureLimitsForPlan(productId: string, metadata?: Record<string, any>): FeatureLimits {
  const plan = getPlanByProductId(productId, metadata);
  return plan?.features || getDefaultFeatureLimits();
}

// Helper function to get reset configuration for a plan
export function getResetConfigForPlan(productId: string, metadata?: Record<string, any>): FeatureResetConfig {
  const plan = getPlanByProductId(productId, metadata);
  return plan?.resetConfig || {
    agents: false,
    conversations: false,
    actions: false,
    users: false
  };
}

// Helper function to reset feature consumption based on reset configuration
export function getResetFeatureConsumption(currentConsumption: FeatureLimits, resetConfig: FeatureResetConfig): FeatureLimits {
  return {
    agents: resetConfig.agents ? 0 : (currentConsumption.agents || 0),
    conversations: resetConfig.conversations ? 0 : (currentConsumption.conversations || 0),
    actions: resetConfig.actions ? 0 : (currentConsumption.actions || 0),
    users: resetConfig.users ? 0 : (currentConsumption.users || 0)
  };
} 
import { createClient } from "../../supabase/client";

export interface FeatureAccessResult {
  canCreateAgent: boolean;
  canCreateConversation: boolean;
  canCreateCustomTool: boolean;
  capacity: Record<string, number>;
  consumption: Record<string, number>;
}

export async function getFeatureAccess(organizationId: string): Promise<FeatureAccessResult | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("subscription_organization")
    .select("feature_capacity, feature_consumption")
    .eq("organization_id", organizationId)
    .maybeSingle();

  if (error || !data) return null;

  const capacity = data.feature_capacity ;
  const consumption = data.feature_consumption ;



  return {
    canCreateAgent: (consumption["agents"] ?? 0) < (capacity["agents"] ?? 0),
    canCreateConversation: (consumption["conversations"] ?? 0) < (capacity["conversations"] ?? 0),
    canCreateCustomTool: (consumption["actions"] ?? 0) < (capacity["actions"] ?? 0),
    capacity,
    consumption,
  };
} 
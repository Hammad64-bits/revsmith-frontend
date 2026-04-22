import { Database } from "@/types/supabase";
import { User } from "@supabase/supabase-js";
import { createAdminClient } from "./server";
import { defaultPrompt, defaultWidgetStyle } from "@/app/defaultAgent";

export type Organization = Database["public"]["Tables"]["organizations"]["Row"];
export type OrganizationUser = Database["public"]["Tables"]["users"]["Row"];

export class SupabaseOrganization {
  private supabase;

  constructor() {
    this.supabase = createAdminClient();
  }

  async createUserWithOrganization(user: User) {
    let organizationId: string;
    let role: string;

    if (user.user_metadata?.organization_id) {
      organizationId = await this.verifyOrganization(
        user.user_metadata.organization_id
      );
      role = user.user_metadata.role;
    } else {
      organizationId = await this.createOrganization(
        user.user_metadata.full_name,
        user.id
      );
      await this.createDefaultSubscription(organizationId);
      await this.createDefaultAgent(user.id, organizationId);
      role = "owner";
    }

    await this.createUser({
      userId: user.id,
      email: user.email as string,
      fullName: user.user_metadata.full_name,
      organizationId,
      role,
    });

    return { organizationId };
  }

  private async verifyOrganization(organizationId: string): Promise<string> {
    const { data: orgData, error: orgError } = await this.supabase
      .from("organizations")
      .select("id")
      .eq("id", organizationId)
      .single();

    if (orgError || !orgData) {
      throw new Error("Invalid organization ID");
    }

    return orgData.id;
  }

  
  private async createOrganization(
    fullName: string,
    userId: string
  ): Promise<string> {
    const { data: newOrg, error: createOrgError } = await this.supabase
      .from("organizations")
      .insert({
        name: `${fullName}'s org`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        user_id: userId,
      })
      .select()
      .single();

    if (createOrgError || !newOrg) {
      throw new Error("Failed to create organization");
    }

    return newOrg.id;
  }

  private async createDefaultSubscription(
    organizationId: string
  ): Promise<void> {
    const defaultFeatureCapacity = {
      users: 3,
      agents: 1,
      actions: 1,
      custom_tools: 0,
      conversations: 200,
    };

    const defaultFeatureConsumption = {
      users: 0,
      agents: 0,
      actions: 0,
      custom_tools: 0,
      conversations: 0,
    };

    const { error: subscriptionError } = await this.supabase
      .from("subscription_organization")
      .insert({
        organization_id: organizationId,
        subscription_id: null,
        feature_capacity: defaultFeatureCapacity,
        feature_consumption: defaultFeatureConsumption,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

    if (subscriptionError) {
      console.error("Error creating default subscription:", subscriptionError);
      // Don't throw error here to avoid breaking the user creation flow
      // The subscription can be created later if needed
    }
  }

  private async createUser({
    userId,
    email,
    fullName,
    organizationId,
    role,
  }: {
    userId: string;
    email: string;
    fullName: string;
    organizationId: string;
    role: string;
  }) {
    const { error: createUserError } = await this.supabase
      .from("users")
      .insert({
        id: userId,
        user_id: userId,
        email,
        full_name: fullName,
        token_identifier: userId,
        organization_id: organizationId,
        role,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

    if (createUserError) {
      throw createUserError;
    }
  }

  async updateOrganization(
    organizationId: string,
    updates: Partial<Organization>
  ) {
    const { data, error } = await this.supabase
      .from("organizations")
      .update(updates)
      .eq("id", organizationId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async removeUser(userId: string, organizationId: string) {
    const { error } = await this.supabase
      .from("users")
      .delete()
      .eq("user_id", userId)
      .eq("organization_id", organizationId);

    if (error) throw error;
  }

  async getCurrentOrganizationByUserId(userId: string) {
    const { data, error } = await this.supabase
      .from("users")
      .select(
        `
        organization:organizations (*)
      `
      )
      .eq("user_id", userId)
      .single();

    if (error) throw error;

    if (!data?.organization) throw new Error("Organization not found");

    return data.organization as unknown as { id: string; name: string };
  }

  async createDefaultAgent(userId: string, organizationId: string) {
    const defaultPersonalityData = defaultPrompt;
    
    const Prompt = `
    # AI Assistant Configuration

    ## Identity
    ${defaultPersonalityData.identity}

    ## Objective
    ${defaultPersonalityData.objective}
    
    ## Tone
    ${defaultPersonalityData.tone.heading}: ${defaultPersonalityData.tone.definition}
    
    ## Response Guidelines
    ${defaultPersonalityData.response.map((r) => `- ${r}`).join("\n")}`;

    // Create the agent using admin client (bypasses RLS)
    const { data: insertedAgent, error: agentError } = await this.supabase
      .from("agents")
      .insert({
        user_id: userId,
        name: "Smith",
        main_prompt: Prompt,
        json_data: defaultPersonalityData,
        organization_id: organizationId,
      })
      .select()
      .single();

    if (agentError || !insertedAgent) {
      console.error("Error creating default agent:", agentError);
      throw new Error("Failed to create default agent");
    }

    // Create widget details
    const { error: widgetError } = await this.supabase
      .from("widget_details")
      .insert({
        agent_id: insertedAgent.id,
        organization_id: organizationId,
        ui_config: defaultWidgetStyle,
      });

    if (widgetError) {
      console.error("Error creating widget details:", widgetError);
      // Non-critical, agent can still function
    }

    return insertedAgent;
  }
}

// Export a singleton instance
export const organizationService = new SupabaseOrganization();

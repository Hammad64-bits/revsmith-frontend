import { BaseManager } from './baseManager';

interface Feature {
    agents: number;
    conversations: number;    
}

export interface SubscriptionOrganization {
  id: number;
  organization_id: string;
  feature_capacity: Feature;
  feature_consumption: Feature;
}

class SubscriptionOrganizationManager extends BaseManager<SubscriptionOrganization> {
  tablename = 'subscription_organization';

  constructor(isAdmin: boolean = false) {
    super(isAdmin);
  }

  async getSubscriptionOrganizationByOrganizationId(organizationId: string){
    return this.findOne({ organization_id: organizationId });
  }

}

export const getSubscriptionOrganizationManager = (isAdmin: boolean = false) => {
  return new SubscriptionOrganizationManager(isAdmin);
}
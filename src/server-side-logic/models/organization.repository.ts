import { BaseManager } from "./baseManager";

export interface Organization {
    id: string;
    time_to_offer_conversation: number;
}

class OrganizationManager extends BaseManager<Organization> {
    tablename = 'organizations';
  
    constructor(isAdmin: boolean = false) {
      super(isAdmin);
    }
  
    async getById(id: string){
      return this.findOne({ id })
    }
  
  }
  
  export function getOrganizationManager(isAdmin: boolean = false) {
    const organizationManager = new OrganizationManager(isAdmin);
    return organizationManager;
  }
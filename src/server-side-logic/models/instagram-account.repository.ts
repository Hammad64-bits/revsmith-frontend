import { BaseManager } from './baseManager';

export interface InstagramAccount {
  id: number;
  agent_id: string;
  user_id: string;
  instagram_user_id: string;
  access_token: string;
  organization_id: string;
  created_at: string;
  updated_at: string;
}

export class InstagramAccountManager extends BaseManager<InstagramAccount> {
  tablename = 'instagram_accounts';

  constructor(isAdmin: boolean = false) {
    super(isAdmin);
  }

  async getInstagramAccountByAccountId(instagramAccountId: string) {
    return this.findOne({ instagram_user_id: instagramAccountId });
  }

  async getInstagramAccountByAgentId(agentId: string) {
    return this.findOne({ agent_id: agentId });
  }
  
}

export function getInstagramAccountManager(isAdmin: boolean = false) {
  const instagramAccountManager = new InstagramAccountManager(isAdmin);
  return instagramAccountManager;
}
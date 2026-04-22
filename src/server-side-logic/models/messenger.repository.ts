import { BaseManager } from './baseManager';

export interface MessengerAccount {
  id: number;
  access_token: string;
  messenger_page_id: string;
  agent_id: string;
  organization_id: string;
  created_at: string;
  updated_at: string;
  is_deleted: boolean;
}

class MessengerAccountManager extends BaseManager<MessengerAccount> {
  tablename = 'messenger_accounts';

  constructor(isAdmin: boolean = false) {
    super(isAdmin);
  }

  async getMessengerAccountByMessengerPageId(messenger_page_id: string){
    return this.findOne({ messenger_page_id: messenger_page_id, is_deleted: false })
  }

  async getMessengerAccountByAgentId(agent_id: string){
    return this.findOne({ agent_id: agent_id, is_deleted: false })
  }

}

export function getMessengerAccountManager(isAdmin: boolean = false) {
  return new MessengerAccountManager(isAdmin);
}
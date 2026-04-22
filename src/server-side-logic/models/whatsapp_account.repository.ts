import { BaseManager } from './baseManager';

export interface WhatsappAccount {
  id: number;
  access_token: string;
  display_phone_number: string;
  phone_number_id: string;
  agent_id: string;
  organization_id: string;
  created_at: string;
  updated_at: string;
  is_deleted: boolean;
}

class WhatsappAccountManager extends BaseManager<WhatsappAccount> {
  tablename = 'whatsapp_business_accounts';

  constructor(isAdmin: boolean = false) {
    super(isAdmin);
  }

  async getWhatsappAccountByPhoneNumberId(phone_number_id: string){
    return this.findOne({ phone_number_id: phone_number_id, is_deleted: false })
  }
}

export function getWhatsappAccountManager(isAdmin: boolean = false) {
  return new WhatsappAccountManager(isAdmin);
}
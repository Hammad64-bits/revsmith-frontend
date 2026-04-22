import { BaseManager } from './baseManager';
import { Conversation } from './conversation.repository';

export interface Customer {
  id: number;
  name?: string;
  whatsapp_phone_number: string;
  whatsapp_phone_number_id: string;
  instagram_account_id: string;
  widget_user_id: string;
  messenger_user_id: string;
}

export interface CreateWhatsappCustomer {
  whatsapp_phone_number: string;
  whatsapp_phone_number_id: string;
  name?: string;
}

export interface CreateInstagramCustomer {
  instagram_account_id: string;
  name: string;
}

export interface CreateWidgetCustomer {
  widget_user_id: string;
}

export interface CreateMessengerCustomer {
  messenger_user_id: string;
}
export interface CustomerWithOpenConversation {
  id: number;
  instagram_account_id: string;
  conversations: Conversation[];
}
class CustomerManager extends BaseManager<Customer> {
  tablename = 'customer';

  constructor(isAdmin: boolean = false) {
    super(isAdmin);
  }

  async getCustomerByPhoneNumberAndPhoneNumberId(phone_number: string, phone_number_id: string){
    return this.findOne({ whatsapp_phone_number: phone_number, whatsapp_phone_number_id: phone_number_id })
  }

  async getCustomerByInstagramAccountId(instagram_account_id: string){
    return this.findOne({ instagram_account_id: instagram_account_id })
  }

  async createCustomer(customer: CreateWhatsappCustomer | CreateInstagramCustomer | CreateWidgetCustomer | CreateMessengerCustomer ){
    return this.createOne( customer )
  }

  async getCustomerByWidgetUserId(widgetUserId: string){
    return this.findOne({ widget_user_id: widgetUserId })
  }
  
  async getCustomerByMessengerUserId(messengerUserId: string){
    return this.findOne({ messenger_user_id: messengerUserId })
  }
  
  async getCustomerByMessengerAccountId( messengerUserId: string ){
    return this.findOne({ messenger_user_id: messengerUserId })
  }
  
  async getCustomerWithOpenConversationByInstagramId(instagramUserId: string, agentId: string) {
    const client = await this.getClient()

    const { data, error } = await client
      .from('customer')
      .select('id, instagram_account_id, conversations:conversations!left(*)')
      .eq('instagram_account_id', instagramUserId)
      .eq('conversations.agent_id', agentId)
      .eq('conversations.is_closed', false)
      .maybeSingle()

    if (error) return null
    return data as unknown as CustomerWithOpenConversation
  }
  
}

export function getCustomerManager(isAdmin: boolean = false) {
  const customerManager = new CustomerManager(isAdmin);
  return customerManager;
}
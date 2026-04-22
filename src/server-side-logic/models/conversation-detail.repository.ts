import { BaseManager } from './baseManager';
import { MessageType } from '../service/fast-api.rest-api.service';

export enum SenderDetailType {
  AI = "ai",
  USER = "user",
  HUMAN = "human"
}

export interface ConversationDetail {
  id?: string;
  conversation_id: string;
  message: string;
  sender_type: SenderDetailType;
  organization_id: string;
  file_url?: string;
  message_type?: MessageType;
  created_at?: string;
  updated_at?: string;
  request_tokens?: number;
  response_tokens?: number;
  cached_tokens?: number;
  no_of_requests?: number;
  structured_response?: Object;
}

class ConversationDetailManager extends BaseManager<ConversationDetail> {
  tablename = 'conversation_details';

  constructor(isAdmin: boolean = false) {
    super(isAdmin);
  }

  async createConversationDetail(conversationDetail: ConversationDetail){
    return this.createOne(conversationDetail)
  }

  async getConversationDetailByConversationId(conversationId: string){
    return this.findMany({conversation_id: conversationId})
  }
}

export function getConversationDetailManager(isAdmin: boolean = false) {
  const conversationDetailManager = new ConversationDetailManager(isAdmin);
  return conversationDetailManager;
}

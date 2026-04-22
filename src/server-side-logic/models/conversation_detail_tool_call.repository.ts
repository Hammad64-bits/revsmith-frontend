import { BaseManager } from './baseManager';
export interface ConversationDetailToolCall {
  id?: string;
  conversation_detail_id: string;
  tool_name: string;
  request?: Object;
  response?: Object;
  sources?: string[];
}
class ConversationDetailToolCallManager extends BaseManager<ConversationDetailToolCall> {
  tablename = 'conversation_detail_tool_call';

  constructor(isAdmin: boolean = false) {
    super(isAdmin);
  }

  async createConversationDetailToolCalls(conversationDetailToolCalls: ConversationDetailToolCall[]){
    return this.createMany( conversationDetailToolCalls )
  }

}

export function getConversationDetailToolCallManager(isAdmin: boolean = false) {
  const conversationDetailToolCallManager = new ConversationDetailToolCallManager(isAdmin);
  return conversationDetailToolCallManager;
}
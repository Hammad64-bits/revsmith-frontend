import { BaseManager } from "./baseManager";

export enum  LogAction{
    CREATED = "created",
    OFFERED = "offered",
    OFFERED_EXPIRED = "offered_expired",
    OFFERED_CANCELLED = "offered_cancelled_by_system",
    REASSIGN = "reassigned",
    PICKED = "picked",
    QUEUED = "queued",
    CLOSED = "closed"
}

export interface ConversationLog {
    id: string;
    conversation_id:string;
    from_user_id:string;
    to_user_id:string;
    actor_id:string;
    created_at:Date;
    event_type:LogAction;
    metadata: Object
}

class ConversationLogRepository extends BaseManager<ConversationLog> {
    tablename = 'conversation_log';
  
    constructor(isAdmin: boolean = false) {
      super(isAdmin);
    }

    async insertConversationLog(conversationTransferLog: Partial<ConversationLog>){
        return this.createOne(conversationTransferLog);
    }
}
  
export function getConversationLogManager(isAdmin: boolean = false) {
    const conversationTransferLogManager = new ConversationLogRepository(isAdmin);
    return conversationTransferLogManager;
}
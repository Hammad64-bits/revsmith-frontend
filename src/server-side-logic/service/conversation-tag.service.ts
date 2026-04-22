import { getConversationTagsManager } from "../models/conversation-tags";


export class ConversationTagService {

    async getConversationTags(conversationId: string) {
        const conversationTagsManager = getConversationTagsManager()
        
        return conversationTagsManager.getConversationTags(conversationId);
    }

    async tagConversation(conversationId: string, tagName: string, subTags: string[] | string, organizationId: string) {
        const conversationTagsManager = getConversationTagsManager(true)

        return conversationTagsManager.tagConversation(conversationId, tagName, subTags, organizationId);
    }

    async untagConversation(conversationId: string, tagName: string) {
        const conversationTagsManager = getConversationTagsManager()

        return conversationTagsManager.untagConversation(conversationId, tagName);
    }

    async untagAllConversation(conversationId: string) {
        const conversationTagsManager = getConversationTagsManager()

        return conversationTagsManager.deleteBy({ conversation_id: conversationId });
    }

    async unsubtagConversation(conversationId: string, subtag: string) {
        const conversationTagsManager = getConversationTagsManager()

        const tags = await conversationTagsManager.getConversationTags(conversationId);
        const tag = tags.find(tag => tag.subtags.includes(subtag));
        if (tag) {
            await conversationTagsManager.unsubtagConversation(conversationId, tag.tag_name, subtag);
        }
    }
}

export const conversationTagService = new ConversationTagService();
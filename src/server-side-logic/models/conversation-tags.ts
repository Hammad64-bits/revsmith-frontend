import { BaseManager } from "./baseManager";

export interface ConversationTags {
    id: number;
    conversation_id: string;
    tag_name: string;
    subtags: string[];
    organization_id: string;
}

class ConversationTagsManager extends BaseManager<ConversationTags> {
    tablename = 'conversation_tags';

    constructor(isAdmin: boolean = false) {
        super(isAdmin);
    }

    async getConversationTags(conversationId: string) {
        return this.findMany({ conversation_id: conversationId }, ["tag_name", "subtags"]);
    }

    async tagConversation(conversationId: string, tagName: string, subTags: string[] | string, organizationId: string) {
        const tag = await this.findOne({ conversation_id: conversationId, tag_name: tagName });
        if (tag) {
            const uniqueSubtags = Array.from(new Set([...tag.subtags, ...(Array.isArray(subTags) ? subTags : [subTags])]));
            await this.update({ id: tag.id }, { subtags: uniqueSubtags });
        } else {
            await this.createOne({ conversation_id: conversationId, tag_name: tagName, subtags: Array.isArray(subTags) ? subTags : [subTags], organization_id: organizationId });
        }
    }

    async untagConversation(conversationId: string, tagName: string) {
        const tag = await this.findOne({ conversation_id: conversationId, tag_name: tagName });
        if (tag) {
            await this.deleteById(tag.id);
        }
    }

    async unsubtagConversation(conversationId: string, tagName: string, subtag: string) {
        const tag = await this.findOne({ conversation_id: conversationId, tag_name: tagName });
        if (tag) {
            await this.update({ id: tag.id }, { subtags: tag.subtags.filter(subtag => subtag !== subtag) });
        }
    }
}


export function getConversationTagsManager(isAdmin: boolean = false) {
    const conversationTagsManager = new ConversationTagsManager(isAdmin);
    return conversationTagsManager;
}
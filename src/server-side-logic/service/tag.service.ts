import { getTagsManager } from "../models/tags.repository";

class TagService {

    async getConversationTags(agentId: string) {
        const tagsManagerAdmin = getTagsManager(true);

        const tags = await tagsManagerAdmin.getTagsByAgentId(agentId)
        return tags
    }

    async createOrUpdateTag(agentId: string, tagName: string, subTags: string[] = [],id?:number) {
        const tagsManagerAdmin = getTagsManager(true);
        
        if (id) {
            const tag = await tagsManagerAdmin.updateTag(id,subTags,tagName)
            return tag
        } else {
            const tag = await tagsManagerAdmin.createOne({
                agent_id: agentId,
                tag_name: tagName,
                subtags: subTags
            })
            return tag
        }
    }

    async deleteConversationTag(id:number) {
        const tagsManagerAdmin = getTagsManager(true);
        
        await tagsManagerAdmin.deleteById(id)
    }
}

export const tagService = new TagService();
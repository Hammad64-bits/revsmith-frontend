import { BaseManager } from "./baseManager";

export interface Tags {
  id:number;
  agent_id:string;
  tag_name:string;
  subtags:string[];
}

class TagsManager extends BaseManager<Tags> {
  tablename = 'tags';

  constructor(isAdmin: boolean = false) {
    super(isAdmin);
  }

  async getTagsByAgentId(agentId: string): Promise<Tags[]> {
    return this.findMany({ agent_id: agentId },["subtags","tag_name","id"]);
  }

  async updateTag(id:number,subtags:string[],tag_name:string) {
    await this.update({id:id},{subtags:subtags,tag_name:tag_name})
  }
  
} 

export function getTagsManager(isAdmin: boolean = false) {
  return new TagsManager(isAdmin);
}
import { getInboxRepository } from "../models/inbox.repository";
import { InboxFilters } from "../utils/inbox-filters";

export class InboxService {
  private repo = getInboxRepository(true);

  async list(orgId: string, filters: InboxFilters, page = 0, pageSize = 20) {
    return await this.repo.getConversations(orgId, filters, page, pageSize);
  }
}

export function getInboxService() {
  return new InboxService();
}

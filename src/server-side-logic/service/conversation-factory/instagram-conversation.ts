import { Conversation, ConversationChannel, getConversationManager } from "../../models/conversation.repository";
import { BaseConversation } from "./base.conversation";
import { ConversationDetail } from "../../models/conversation-detail.repository";
import { InstagramMediaMetadata, Message, MessageType } from "../fast-api.rest-api.service";
import { getRedisClient } from "@/utils/redis.client";
import { ConversationStatus } from "../../models/conversation.repository";
import { InstagramAccount, getInstagramAccountManager } from "@/server-side-logic/models/instagram-account.repository";
import { InstagramWebhookMessage } from "@/server-side-logic/interface/intsagram.message.interface";
import { InstagramService } from "../instagram-rest.service";
import { uploadMedia } from "@/utils/utils";
import { waitUntil } from "@vercel/functions";
import { NotificationOptions } from "./base.conversation";

export class InstagramConversation extends BaseConversation {
    private instagramAccountId?: string;
    private senderId?: string;
    private instagramAccount?: InstagramAccount;
    messages: Message[] = [];

    constructor(necsessaryData?: { instagramAccount: InstagramAccount, senderId: string }) {
        super(ConversationChannel.INSTAGRAM);

        if (necsessaryData) {
            this.senderId = necsessaryData.senderId
            this.instagramAccount = necsessaryData.instagramAccount
            this.instagramAccountId = necsessaryData.instagramAccount.instagram_user_id
        }
    }

    private async getMessagesFromRedis() {
        const redis = await getRedisClient();
        const redisData = await redis.get(`instagram:${this.instagramAccountId}:${this.senderId}`)
        const messages = JSON.parse(redisData as string) as InstagramWebhookMessage[]
        return messages;
    }

    private async removeMessagesFromCache(instagramAccountId: string, senderId: string, ids: string[]) {
        const redis = await getRedisClient();
        const redisData = await redis.get(`instagram:${instagramAccountId}:${senderId}`)
        const messages = JSON.parse(redisData as string) as InstagramWebhookMessage[]
        const filteredMessages = messages.filter((message: InstagramWebhookMessage) => !ids.includes(message.messageId))
        await redis.set(`instagram:${instagramAccountId}:${senderId}`, JSON.stringify(filteredMessages))
    }

    async mapIncomingPayload(): Promise<void> {
        if (!this.instagramAccount) throw new Error("Instagram account not found");

        const messages = await this.getMessagesFromRedis();

        if (!messages.length) throw new Error("No messages found");

        for (const msg of messages) {

            const { messageType, text, mediaId, mimeType, messageId } = msg;
            const { organization_id: organizationId } = this.instagramAccount;

            if (messageType === MessageType.TEXT && text) {
                this.messages.push({
                    channel: this.channel,
                    messageType: msg.messageType,
                    text: msg.text || "",
                    metadata: { id: messageId },
                });
            }

            else if ([MessageType.IMAGE, MessageType.AUDIO].includes(messageType) && mediaId && this.instagramAccountId) {
                const mediaUpload = await uploadMedia({ mediaId, organizationId, mediaType: messageType })
                this.messages.push({
                    channel: this.channel,
                    messageType: messageType,
                    text: text || "",
                    metadata: {
                        id: messageId,
                        mediaId,
                        mime_type: mimeType as string,
                        fileUrl: mediaUpload?.data?.fullPath
                    }
                })
            }
        }
    }

    async sendMessageToChannel(detail: ConversationDetail) {
        const instagramAccountManagerAdmin = getInstagramAccountManager(true)

        if (!this.instagramAccount) {
            const conversationManager = getConversationManager(true);
            const conversation = await conversationManager.getConversationWithCustomerDetails(detail.conversation_id)
            this.instagramAccount = await instagramAccountManagerAdmin.getInstagramAccountByAgentId(conversation.agent_id)
            this.senderId = conversation.customer.instagram_account_id

        }

        if (! this.senderId || ! this.instagramAccount ) throw new Error("Sender ID and instagram account ID are required");

        const payload = {
            instagramAccountId: this.instagramAccount.instagram_user_id,
            recipientId: this.senderId,
            text: detail.message,
            accessToken: this.instagramAccount.access_token,
        };

        await InstagramService.sendInstagramMessage(payload);
    }

    async processIcomingMessages(conversation: Conversation): Promise<ConversationDetail | null > {
        if (!this.instagramAccount || !this.senderId || !this.instagramAccountId) throw new Error("Instagram account, sender ID and instagram account ID are required");

        waitUntil(this.processIncomingMessages(conversation))

        const aiConversationDetail = await this.trasnferMessagesToAI(conversation, conversation.agent_id)
      
        if (conversation.status === ConversationStatus.AI && aiConversationDetail) {
            await this.sendMessageToChannel(aiConversationDetail)
        }

        const ids = this.messages.map((message) => {
            const instagramMetadata = message.metadata as InstagramMediaMetadata
            return instagramMetadata.id
        })

        waitUntil(this.removeMessagesFromCache(this.instagramAccountId, this.senderId, ids))

        return aiConversationDetail
    }

    async sendNotificationToChannel(text: string, conversationId: string, options?:NotificationOptions) {
        const instagramAccountManagerAdmin = getInstagramAccountManager(true)

        const conversationManager = getConversationManager(true);
        const conversation = await conversationManager.getConversationWithCustomerDetails(conversationId)
        this.instagramAccount = await instagramAccountManagerAdmin.getInstagramAccountByAgentId(conversation.agent_id)
        this.senderId = conversation.customer.instagram_account_id

        await InstagramService.sendInstagramMessage({
            instagramAccountId: this.instagramAccount.instagram_user_id,
            recipientId: this.senderId,
            text: text,
            accessToken: this.instagramAccount.access_token,
        })
    }

    async sendHumanMessageToChannel(detail: ConversationDetail) {
        await Promise.all([
            this.sendMessageToChannel(detail),
            this.saveAndBroadcast(detail)
        ])
    }
}
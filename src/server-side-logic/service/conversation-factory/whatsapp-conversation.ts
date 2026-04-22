import { Conversation, ConversationChannel, getConversationManager } from "../../models/conversation.repository";
import { BaseConversation } from "./base.conversation";
import { WhatsappAccount, getWhatsappAccountManager } from "../../models/whatsapp_account.repository";
import { WhatsAppService, SendMessageParams } from "../whatsapp-rest.service";
import { ConversationDetail } from "../../models/conversation-detail.repository";
import { Message, MessageType } from "../fast-api.rest-api.service";
import { WhatsappWebhookMessage } from "../../interface/whatsapp.message.interface";
import { getRedisClient } from "@/utils/redis.client";
import { ConversationStatus } from "../../models/conversation.repository";
import { WhatsappMediaMetadata } from "../fast-api.rest-api.service";
import { waitUntil } from "@vercel/functions";
import { createAdminClient } from "../../../../supabase/server";
import { NotificationOptions } from "./base.conversation";
import { conversationService } from "../conversation.service";
import { conversationHandoffService } from "../conversation-handoff.service";

interface PhoneNumberFormatRules {
  includePlusPrefix: boolean;
  includeCountryCode: boolean;
  groupingStrategy: string;
  separator: string;
  defaultGroupSize?: number;
}

interface PhoneNumberFormatConfig {
  presetId: string;
  presetName: string;
  formattingRules: PhoneNumberFormatRules;
  sample: string;
}

export class WhatsappConversation extends BaseConversation {
    private phoneNumberId?: string;
    private customerPhone?: string;
    private whatsappAccount: WhatsappAccount | null = null;
    messages: Message[] = [];

    constructor( necsessaryData?: { whatsappAccount: WhatsappAccount, customerPhone: string } ) {
      super(ConversationChannel.WHATSAPP);
      if (necsessaryData) {
        this.whatsappAccount = necsessaryData.whatsappAccount;
        this.phoneNumberId = necsessaryData.whatsappAccount.phone_number_id;
        this.customerPhone = necsessaryData.customerPhone;
      }
    }

    private async getMessagesFromRedis() {
        const redis = await getRedisClient();
        const redisData = await redis.get(`whatsapp:${this.phoneNumberId}:${this.customerPhone}`) 
        const messages = JSON.parse(redisData as string) as WhatsappWebhookMessage[]
        return messages;
    }

    private async removeMessagesFromCache(phoneNumberId: string, customerPhone: string,ids:string[]) {
        const redis = await getRedisClient();
        const redisData = await redis.get(`whatsapp:${phoneNumberId}:${customerPhone}`)
        const messages = JSON.parse(redisData as string) as WhatsappWebhookMessage[]
        const filteredMessages = messages.filter((message: WhatsappWebhookMessage) => ! ids.includes(message.messageId))
        await redis.set(`whatsapp:${phoneNumberId}:${customerPhone}`, JSON.stringify(filteredMessages))
    }

    async mapIncomingPayload(): Promise<void> {
        if (!this.whatsappAccount) throw new Error("Whatsapp account not found");

        const messages = await this.getMessagesFromRedis();

        console.log("messages from redis", messages)

        if (! messages.length ) throw new Error(" No messages found"); 

        for (const msg of messages) {

            const { messageType, text, mediaId, mimeType, messageId } = msg;
            const { access_token: accessToken, organization_id: organizationId } = this.whatsappAccount;

            if ( messageType === MessageType.TEXT && text ) {
                this.messages.push({
                    channel: this.channel,
                    messageType: msg.messageType,
                    text: msg.text || "",
                    metadata: { id: messageId, phoneNumberId: this.phoneNumberId },
                    });
            }

            else if ( [ MessageType.IMAGE, MessageType.AUDIO, MessageType.VIDEO, MessageType.DOCUMENT ].includes(messageType) && mediaId && this.phoneNumberId ) {
               const mediaUpload = await WhatsAppService.uploadMedia({ mediaId,accessToken, organizationId, mediaType: messageType })
                this.messages.push({
                    channel: this.channel,
                    messageType: messageType,
                    text: text || "",
                    metadata: {
                        id: messageId,
                        mediaId,
                        phoneNumberId: this.phoneNumberId,
                        mime_type: mimeType,
                        fileUrl: mediaUpload?.data?.fullPath
                    }
                })
            }
        }
    }
  
    async sendMessageToChannel(detail: ConversationDetail) {
      const conversationManager = getConversationManager(true);
      const whatsappAccountManagerAdmin = getWhatsappAccountManager(true);
      
      if (! this.whatsappAccount || ! this.customerPhone ) {
        const conversation = await conversationManager.getConversationWithCustomerDetails(detail.conversation_id)
        this.whatsappAccount = await whatsappAccountManagerAdmin.getWhatsappAccountByPhoneNumberId( conversation.customer.whatsapp_phone_number_id )
        this.customerPhone = conversation.customer.whatsapp_phone_number
      }
  
      const payload: SendMessageParams = {
        phoneNumber: this.customerPhone,
        message: detail.message,
        accessToken: this.whatsappAccount.access_token,
        phoneNumberId: this.whatsappAccount.phone_number_id,
      };

      await WhatsAppService.sendMessage(payload);
    }

    async processIcomingMessages(conversation:Conversation,metadata:object): Promise<ConversationDetail | null > {
        if (!this.whatsappAccount || !this.customerPhone || !this.phoneNumberId ) throw new Error("Whatsapp account, customer phone and phone number id are required");

        const { id } = this.messages[this.messages.length - 1]?.metadata as WhatsappMediaMetadata

        if (conversation.status === ConversationStatus.AI) {

            waitUntil(WhatsAppService.markMessageReadWithTypingIndicator({
                accessToken: this.whatsappAccount.access_token,
                phoneNumberId: this.whatsappAccount.phone_number_id,
                messageId: id,
                typingIndicatorType: 'text'
            }))
        }

        waitUntil(this.processIncomingMessages(conversation))
        if (this.messages.some(message => [MessageType.DOCUMENT, MessageType.VIDEO].includes(message.messageType))){
            await conversationHandoffService.addConversationToQueue(conversation.id)
            conversation.status = ConversationStatus.HUMAN;
        }
        
        const aiConversationDetail = await this.trasnferMessagesToAI(conversation, conversation.agent_id, metadata)

        if ( conversation.status === ConversationStatus.AI  && aiConversationDetail ) {
            await this.sendMessageToChannel( aiConversationDetail )
        }

        const ids = this.messages.map((message) => {
            const whatsappMetadata = message.metadata as WhatsappMediaMetadata
            return whatsappMetadata.id
        })

        waitUntil(this.removeMessagesFromCache( this.phoneNumberId, this.customerPhone, ids))
    
        return aiConversationDetail;
    }
  
    async sendNotificationToChannel( text: string, conversationId: string, options?:NotificationOptions ) {
        const conversationManager = getConversationManager(true);
        const whatsappAccountManagerAdmin = getWhatsappAccountManager(true);

        const conversation = await conversationManager.getConversationWithCustomerDetails(conversationId)
        this.whatsappAccount = await whatsappAccountManagerAdmin.getWhatsappAccountByPhoneNumberId( conversation.customer.whatsapp_phone_number_id )
        this.customerPhone = conversation.customer.whatsapp_phone_number

        await WhatsAppService.sendMessage({
            phoneNumber: this.customerPhone,
            message: text,
            accessToken: this.whatsappAccount.access_token,
            phoneNumberId: this.whatsappAccount.phone_number_id,
        })
    }

    async sendHumanMessageToChannel(detail: ConversationDetail) {
        await Promise.all([
            this.sendMessageToChannel(detail),
            this.saveAndBroadcast(detail)
        ])
    }

    /**
     * Fetch phone number formatting configuration from integrations table
     */
    protected async getPhoneNumberFormatConfig(agentId: string): Promise<PhoneNumberFormatConfig | null> {
        try {
            const supabase = await createAdminClient();
            console.log("fetching number")
            const { data, error } = await supabase
                .from('integration')
                .select('metadata')
                .eq('agent_id', agentId)
                .eq('type', 'custom')
                .single();

            if (error || !data?.metadata) {
                console.log(`No phone number formatting config found for agent ${agentId}`);
                return null;
            }

            const phoneNumberFormat = (data.metadata as any)?.phoneNumberFormat;
            if (!phoneNumberFormat) {
                console.log(`No phoneNumberFormat found in metadata for agent ${agentId}`);
                return null;
            }

            return phoneNumberFormat as PhoneNumberFormatConfig;
        } catch (error) {
            console.error(`Error fetching phone number format config for agent ${agentId}:`, error);
            return null;
        }
    }

    /**
     * Format phone number using the configuration rules
     */
    protected formatPhoneNumber(rawNumber: string, rules: PhoneNumberFormatRules): string {
        try {
            
            if (!rawNumber || rawNumber.length < 7) {
                console.warn(`Invalid phone number format: ${rawNumber}`);
                return rawNumber;
            }

            // Parse country code and national number
            const { countryCode, nationalNumber } = this.parsePhoneNumber(rawNumber);
            if (!countryCode || !nationalNumber) {
                console.warn(`Could not parse phone number: ${rawNumber}`);
                return rawNumber;
            }

            let formatted = "";

            // Apply plus prefix if required
            if (rules.includePlusPrefix) {
                formatted += "+";
            }

            if (rules.includeCountryCode) {
                formatted += countryCode;
            }

           
            let numberToFormat = nationalNumber;
            if (!rules.includeCountryCode && countryCode === "92") {
                numberToFormat = "0" + nationalNumber;
            }

            switch (rules.groupingStrategy) {
                case "international_groups":
                    if (rules.includeCountryCode) {
                        formatted += rules.separator;
                    }
                    formatted += this.applyInternationalGrouping(numberToFormat, rules.defaultGroupSize || 3, rules.separator);
                    break;
                case "none":
                default:
                    formatted += numberToFormat;
                    break;
            }

            return formatted;
        } catch (error) {
            console.error(`Error formatting phone number ${rawNumber}:`, error);
            return rawNumber;
        }
    }

    /**
     * Parse raw phone number into country code and national number
     */
    protected parsePhoneNumber(rawNumber: string): { countryCode: string; nationalNumber: string } {
        // Remove any non-digit characters first
        const digitsOnly = rawNumber.replace(/\D/g, '');
        
        if (!digitsOnly || digitsOnly.length < 7) {
            console.warn(`Invalid phone number: ${rawNumber}`);
            return { countryCode: '', nationalNumber: '' };
        }

        // Try different country code lengths (most common first)
        const possibleLengths = [2, 1, 3, 4]; // Most countries are 2 digits

        for (const length of possibleLengths) {
            const potentialCode = digitsOnly.substring(0, length);
            const potentialNational = digitsOnly.substring(length);

            // Basic validation
            if (potentialCode.length >= 1 && potentialCode.length <= 4 &&
                potentialNational.length >= 6 && potentialNational.length <= 12 &&
                /^\d+$/.test(potentialCode) && /^\d+$/.test(potentialNational)) {

                return {
                    countryCode: potentialCode,
                    nationalNumber: potentialNational
                };
            }
        }

        // Fallback: assume 2-digit country code
        if (digitsOnly.length >= 8) {
            return {
                countryCode: digitsOnly.substring(0, 2),
                nationalNumber: digitsOnly.substring(2)
            };
        }

        console.warn(`Could not parse phone number: ${rawNumber}`);
        return { countryCode: '', nationalNumber: '' };
    }

    /**
     * Apply international grouping (e.g., 321321321 -> 321 321 321)
     */
    protected applyInternationalGrouping(nationalNumber: string, groupSize: number, separator: string): string {
        const groups = [];
        let remaining = nationalNumber;

        while (remaining.length > 0) {
            const chunkSize = Math.min(groupSize, remaining.length);
            groups.push(remaining.substring(0, chunkSize));
            remaining = remaining.substring(chunkSize);
        }

        return groups.join(separator);
    }

    /**
     * Main method to format phone number with fallback
     */
    public async formatPhoneNumberForAgent(rawNumber: string, agentId: string): Promise<string> {
        try {
            console.log(`Starting phone number formatting for agent ${agentId}:`, rawNumber);
            
            const config = await this.getPhoneNumberFormatConfig(agentId);

            console.log("Fetched phone number format config from DB:", config);
            
            if (!config) {
                console.log(`No formatting config found for agent ${agentId}, using original: ${rawNumber}`);
                return rawNumber;
            }

            const formatted = this.formatPhoneNumber(rawNumber, config.formattingRules);

            if (!formatted || formatted.length < 7) {
                console.warn(`Formatting failed for ${rawNumber}, using original`);
                return rawNumber;
            }

            console.log(`Successfully formatted phone number: ${rawNumber} -> ${formatted} using preset ${config.presetId}`);
            return formatted;

        } catch (error) {
            console.error(`Error in formatPhoneNumberForAgent for ${rawNumber}:`, error);
            return rawNumber; // Always fallback to original
        }
    }
}
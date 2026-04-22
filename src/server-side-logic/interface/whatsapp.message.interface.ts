import { MessageType } from "../service/fast-api.rest-api.service";

export interface WhatsappWebhookMessage {
  phoneNumberId: string;
  customerPhone: string;
  customerName?: string;
  text: string | null;
  messageId: string;
  mediaId: string | null;
  messageType: MessageType;
  mimeType?: string;
}
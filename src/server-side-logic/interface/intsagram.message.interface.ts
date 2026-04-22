import { MessageType } from "../service/fast-api.rest-api.service";

export interface InstagramWebhookMessage {
  instagramAccountId: string;
  senderId: string;
  recipientId: string;
  text: string | null;
  messageId: string;
  mediaId: string | null;
  messageType: MessageType;
  mimeType: string | null;
  timestamp: number;
}
import { MessageType } from "../service/fast-api.rest-api.service";

export interface WidgetMessage {
  messageType: MessageType;
  body: string;
  meidaFile?: File;
  organizationId: string;
}
export interface Message {
  content: string;
  role: "user" | "ai" | "human" | "notification" | "AI";
  id?: string;
  timestamp: Date;
  messageType?: string;           // 'image', 'audio', etc.
  structuredResponse?: any;      // The data for the specific message type
  media?: {
    fileUrl?: string;
    fileName?: string;
    filePath?: string;
    type?: 'image' | 'audio';
  };
}

export interface MessageTypeComponentProps {
  message: Message;
}

export type MessageTypeComponent = React.FC<MessageTypeComponentProps>;

import { useState, useRef, useEffect } from 'react';
import { clientApi } from '@/app/api/axiosWrapper';
import { createClient } from '../../supabase/client';
import { Message } from '@/components/widget-page/message-types-ui/types';

interface MediaFile {
  file: File;
  type: 'image' | 'audio';
  preview?: string;
  id: string;
}

interface FingerprintData {
  visitorId: string;
  confidence: any;
  components: any;
  version: string;
}

enum ConversationChannel {
  PLAYGROUND = "playground",
  WIDGET = "widget",
  WHATSAPP = "whatsapp"
}

interface ConversationResponse {
  id: string;
  conversation_id: string;
  status: "AI" | "human";
  message?: string;
  message_type?: string;
  structured_response?: any;
}

interface OpenConversationResponse {
  conversationId: string;
  status: "AI" | "human";
  is_closed?: boolean;
  conversation_details?: Array<{
    id: string;
    message: string;
    sender_type: string;
    created_at: string;
    media_url?: string;
    media_file_name?: string;
    media_file_path?: string;
    media_type?: 'image' | 'audio';
  }>;
}

interface UseMessageHandlerProps {
  agentId: string;
  organizationId: string;
  isShopifyAgent?: boolean;
  shopify_domain?: string;
  widgetUserId?: string;
  isPreview?: boolean;
}

interface UseMessageHandlerReturn {
  messages: Message[];
  isLoading: boolean;
  conversationId: string;
  conversationStatus: "AI" | "human";
  isConversationClosed: boolean;
  error: string;
  fetchFingerprint: () => Promise<void>;
  sendMessage: (messageText?: string, mediaFiles?: MediaFile[]) => Promise<void>;
  clearError: () => void;
  addMessage: (message: Message) => void;
  updateMessage: (id: string, updates: Partial<Message>) => void;
}

export const useMessageHandler = ({
  agentId,
  organizationId,
  isShopifyAgent = false,
  shopify_domain = "example.com",
  isPreview = false,
  widgetUserId
}: UseMessageHandlerProps): UseMessageHandlerReturn => {

  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState("");
  const [conversationStatus, setConversationStatus] = useState<"AI" | "human">("AI");
  const [isConversationClosed, setIsConversationClosed] = useState(false);
  const [error, setError] = useState("");
  const errorTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // states for fingerprint
  const [fingerprintAgent, setFingerprintAgent] = useState<any>(null);
  const [fingerprintData, setFingerprintData] = useState<FingerprintData | null>(null);

  const fetchFingerprint = async () => {
    try {

      // Dynamic import for client-side only
      const FingerprintJS = (await import('@fingerprintjs/fingerprintjs')).default;

      // Initialize the agent at application startup.
      const fpPromise = FingerprintJS.load();
      const agent = await fpPromise;
      setFingerprintAgent(agent);

      // Use the agent directly instead of waiting for state update
      const result = await agent.get();

      const fingerprintData: FingerprintData = {
        visitorId: result.visitorId,
        confidence: result.confidence,
        components: result.components,
        version: result.version
      };

      setFingerprintData(fingerprintData);
    } catch (error) {
      console.error('Error in fingerprint initialization or collection:', error);
    }
  };

  const fetchOpenConversation = async (visitorId: string, agentId: string) => {
    try {
      const response = await clientApi.post('/api/conversation/public/open-conversation', {
        agentId: agentId,
        widgetUserId: visitorId,
      })

      if (response.status === 200 && response.data) {


        const conversation = response.data as OpenConversationResponse;
        // Set conversation ID and status
        setConversationId(conversation.conversationId);
        setConversationStatus(conversation.status as "AI" | "human");

        // Set conversation closed state if available
        if (conversation.is_closed !== undefined) {
          setIsConversationClosed(conversation.is_closed);
        }

        // Load previous messages if they exist
        if (conversation.conversation_details && Array.isArray(conversation.conversation_details)) {
          const previousMessages: Message[] = conversation.conversation_details.map((detail: any) => ({
            content: detail.message,
            role: detail.sender_type === 'user' ? 'user' :
              detail.sender_type === 'ai' ? 'ai' :
                detail.sender_type === 'human' ? 'human' : 'notification',
            id: detail.id,
            timestamp: new Date(detail.created_at),
            // Handle media if present
            ...(detail.media_url && {
              media: {
                fileUrl: detail.media_url,
                fileName: detail.media_file_name,
                filePath: detail.media_file_path,
                type: detail.media_type
              }
            })
          }));
          setMessages(previousMessages);
        }
      }
    } catch (error) {
      console.error('Error fetching open conversation:', error);
    }
  };

  // Handle fetchOpenConversation when fingerprint data is available
  useEffect(() => {
    if (fingerprintData?.visitorId && agentId) {
      fetchOpenConversation(fingerprintData.visitorId, agentId);
    }
  }, [fingerprintData]);

  const setErrorWithAutoClear = (errorMessage: string) => {
    setError(errorMessage);

    if (errorTimeoutRef.current) {
      clearTimeout(errorTimeoutRef.current);
    }

    errorTimeoutRef.current = setTimeout(() => {
      setError("");
      errorTimeoutRef.current = null;
    }, 5000);
  };

  const clearError = () => {
    setError("");
    if (errorTimeoutRef.current) {
      clearTimeout(errorTimeoutRef.current);
      errorTimeoutRef.current = null;
    }
  };

  const addMessage = (message: Message) => {
    setMessages(prev => [...prev, message]);
  };

  const updateMessage = (id: string, updates: Partial<Message>) => {
    setMessages(prev =>
      prev.map(msg =>
        msg.id === id ? { ...msg, ...updates } : msg
      )
    );
  };

  useEffect(() => {
    if (!organizationId || !conversationId) return;

    const supabase = createClient();
    let messagesSubscription: any = null;

    const setupSubscriptions = async () => {
      messagesSubscription = supabase
        .channel(`conversation-messages-${conversationId}`, {
          config: { broadcast: { self: false } },
        })
        .on("broadcast", { event: "new-message" }, (payload) => {
          const messageData = payload.payload || payload;
          if (messageData && messageData.message && messageData.sender_type) {

            if (messageData.sender_type !== "human") {
              return;
            }
            
            setConversationStatus("human");
        
            setIsLoading(true);
            setIsLoading(false);
            
            setMessages((prev) => {
              return ([
                ...prev,
                {
                  content: messageData.message,
                  role: "human",
                  id: messageData.id,
                  timestamp: new Date(),
                  messageType: messageData.messageType,
                  structuredResponse: messageData.structuredResponse,
                  media: messageData.media ? {
                    fileUrl: messageData.media.fileUrl,
                    fileName: messageData.media.fileName,
                    filePath: messageData.media.filePath,
                    type: messageData.media.type
                  } : undefined
                },
              ]);
            });
          }
        })
        .on("broadcast", { event: "notification" }, (payload) => {
          
          const notificationData = payload.payload || payload;
          if (notificationData && notificationData.message) {
            

            if (notificationData.message.includes("now closed")) {
              setIsConversationClosed(true);
              setConversationId("");
              setConversationStatus("AI");
            }

            if (notificationData.message.includes("now open")) {
              setIsConversationClosed(false);
            }

            setMessages((prev) => [
              ...prev,
              {
                content: notificationData.message,
                role: "notification",
                id: notificationData.id,
                timestamp: new Date(),
                messageType: notificationData.messageType,
                structuredResponse: notificationData.structuredResponse,
              },
            ]);
          }
        })
        .subscribe();
    };

    setupSubscriptions();

    return () => {
      if (messagesSubscription) supabase.removeChannel(messagesSubscription);
    };
  }, [organizationId, conversationId, conversationStatus]);

  const sendMessage = async (messageText?: string, mediaFiles?: MediaFile[]) => {
    if (!messageText?.trim() && (!mediaFiles || mediaFiles.length === 0)) return;
    if (isLoading) return;

    if (isConversationClosed) {
      setIsConversationClosed(false);
    }

    const messageToSend = messageText || "";
    setIsLoading(true);
    setError("");
    if (errorTimeoutRef.current) {
      clearTimeout(errorTimeoutRef.current);
      errorTimeoutRef.current = null;
    }

    if (messageText) {
      setMessages(prev => [...prev, { content: messageToSend, role: "user", timestamp: new Date() }]);
    }

    try {
      if (mediaFiles && mediaFiles.length > 0) {
        for (const mediaFile of mediaFiles) {
          setMessages(prev => [...prev, {
            content: `Sent ${mediaFile.type}`,
            role: "user",
            timestamp: new Date(),
            messageType: mediaFile.type,
            media: {
              fileUrl: mediaFile.preview || URL.createObjectURL(mediaFile.file),
              fileName: mediaFile.file.name,
              filePath: undefined,
              type: mediaFile.type
            }
            
          }]);

          const formData = new FormData();
          formData.append('agentId', agentId);
          formData.append('organizationId', organizationId);
          formData.append('messageType', mediaFile.type);
          formData.append('file', mediaFile.file);
          
          if (conversationId) {
            formData.append('conversationId', conversationId);
          } 
          
          if (!isPreview) {
            formData.append('conversationChannel', ConversationChannel.WIDGET);
            formData.append('widgetUserId', fingerprintData?.visitorId || "");
          }else{
            if(isShopifyAgent){
              formData.append('widgetUserId', widgetUserId || "");
              formData.append('conversationChannel', ConversationChannel.WIDGET);
              formData.append('metadata', JSON.stringify({ shopify_domain }));
            }else{
              formData.append('conversationChannel', ConversationChannel.PLAYGROUND);
            }
          }

          const response = await clientApi.post('/api/conversation/public/send', formData);

          if (response.status !== 200) {
            throw new Error('Failed to upload media');
          }

          const data = response.data as ConversationResponse;

          if (!conversationId && data.conversation_id) {
            setConversationId(data.conversation_id);
          }

          if (data.status && data.status !== conversationStatus) {
            setConversationStatus(data.status as "AI" | "human");
          }

          if (data.message || data.message_type === 'table') {
            setIsLoading(false);
            const role: "ai" | "human" = data.status as "ai" | "human";

            setMessages((prev) => {
              const isDuplicate = data.id
                ? prev.some(msg => msg.id === data.id)
                : prev.some(msg =>
                  msg.content === data.message && msg.role === role
                );

              if (isDuplicate) {
                return prev;
              }

              return [...prev, {
                content: data.message || "Media processed successfully",
                role,
                id: data.id,
                timestamp: new Date(),
                messageType: data.message_type,
                structuredResponse: data.structured_response
              }];
            });
          }
        }

      } else {
        const formData = new FormData();
        formData.append('agentId', agentId);
        formData.append('organizationId', organizationId);
        formData.append('messageType', 'text');
        formData.append('body', messageToSend);
      
        if (conversationId) {
          formData.append('conversationId', conversationId);
        }
        
        if (!isPreview) {
          formData.append('conversationChannel', ConversationChannel.WIDGET);
          formData.append('widgetUserId', fingerprintData?.visitorId || "");
        }else{
          if(isShopifyAgent){
            formData.append('widgetUserId', widgetUserId || "");
            formData.append('conversationChannel', ConversationChannel.WIDGET);
            formData.append('metadata', JSON.stringify({ shopify_domain }));
          }else{
            formData.append('conversationChannel', ConversationChannel.PLAYGROUND);
          }
        }

        const response = await clientApi.post('/api/conversation/public/send', formData);

        if (response.status !== 200) {
          throw new Error('Failed to send message');
        }

        const data = response.data as ConversationResponse;

        if (!conversationId && data.conversation_id) {
          setConversationId(data.conversation_id);
        }

        if (data.status && data.status !== conversationStatus) {
          setConversationStatus(data.status as "AI" | "human");
        }

        if (data.message || data.message_type === 'table') {
          setIsLoading(false);
          const role: "ai" | "human" = data.status as "ai" | "human";

          setMessages((prev) => {
            const isDuplicate = data.id
              ? prev.some(msg => msg.id === data.id)
              : prev.some(msg =>
                msg.content === data.message && msg.role === role
              );

            if (isDuplicate) {
              return prev;
            }

            return [...prev, {
              content: data.message!,
              role,
              id: data.id,
              timestamp: new Date(),
              messageType: data.message_type,
              structuredResponse: data.structured_response
            }];
          });
        }
      }
    } catch (err: any) {
      console.error("Error sending message:", err);
      setErrorWithAutoClear("Message couldn't be delivered");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    return () => {
      if (errorTimeoutRef.current) {
        clearTimeout(errorTimeoutRef.current);
        errorTimeoutRef.current = null;
      }
    };
  }, []);

  return {
    messages,
    isLoading,
    conversationId,
    conversationStatus,
    isConversationClosed,
    error,
    fetchFingerprint,
    sendMessage,
    clearError,
    addMessage,
    updateMessage,
  };
};

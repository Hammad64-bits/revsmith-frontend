export interface SendMessageParams {
  recipientId: string;
  message: string;
  accessToken: string;
  pageId: string;
}

interface MessengerResponse {
  success: boolean;
  data?: any;
  error?: any;
}

export type SenderAction = 'typing_on' | 'typing_off' | 'mark_seen';

export interface SendSenderActionParams {
  recipientId: string;
  accessToken: string;
  pageId?: string;
  action: SenderAction;
}

export class MessengerRestService {

  static async sendMessage(payload: SendMessageParams): Promise<MessengerResponse> {
    try {
      const { recipientId, message, accessToken } = payload;

      const url = `https://graph.facebook.com/v17.0/me/messages?access_token=${accessToken}`;

      const messagePayload = {
        recipient: { id: recipientId },
        message: { text: message },
      };

      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(messagePayload),
      });

      const data = await response.json();
      
      if (!response.ok) {
        console.error('Error response from Messenger API:', data);
        return { success: false, error: data };
      }
      
      return { success: true, data };
    } catch (error) {
      console.error('Error sending Messenger message:', error);
      return { success: false, error };
    }
  }

  static async sendSenderAction(params: SendSenderActionParams): Promise<MessengerResponse> {
    const { recipientId, accessToken, pageId, action } = params;

    try {
      const base = pageId && pageId.trim().length > 0 ? pageId : 'me';
      const url = `https://graph.facebook.com/v17.0/${base}/messages?access_token=${accessToken}`;

      const body = {
        recipient: { id: recipientId },
        sender_action: action,
      };

      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data };
      }

      return { success: true, data };
    } catch (error) {
      return { success: false, error };
    }
  }

  static async unsubscribeAppFromPage(params: { accessToken: string; pageId: string }): Promise<MessengerResponse> {
    const { accessToken, pageId } = params;
    try {
      const url = `https://graph.facebook.com/v22.0/${pageId}/subscribed_apps?access_token=${accessToken}`;
      const response = await fetch(url, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      });
      const data = await response.json();
      if (!response.ok) {
        return { success: false, error: data };
      }
      return { success: true, data };
    } catch (error) {
      return { success: false, error };
    }
  }
  
  static async typingOn(params: Omit<SendSenderActionParams, 'action'>): Promise<MessengerResponse> {
    return this.sendSenderAction({ ...params, action: 'typing_on' });
  }

  static async markMessageAsRead(params: Omit<SendSenderActionParams, 'action'>): Promise<MessengerResponse> {
    return this.sendSenderAction({ ...params, action: 'mark_seen' });
  }

  static async typingOff(params: Omit<SendSenderActionParams, 'action'>): Promise<MessengerResponse> {
    return this.sendSenderAction({ ...params, action: 'typing_off' });
  }

  static async getFacebookFirstName(userId:string,accessToken:string) {
    try {
      const url = `https://graph.facebook.com/v17.0/${userId}?fields=first_name,last_name&access_token=${accessToken}`;
      const response = await fetch(url);
      const data = await response.json();
      return {
        firstName: data.first_name,
        lastName: data.last_name,
      };
    } catch (error) {
      return null;
    }
  }
}
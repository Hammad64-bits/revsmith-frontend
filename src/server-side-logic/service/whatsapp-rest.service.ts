import { supabaseStorage } from "../models/supabase-storage";
import { MessageType } from "./fast-api.rest-api.service";

export interface WhatsappMetadata {
  phone_number: string;
  accessToken: string;
  phoneNumberId: string;
}

export interface SendMessageParams {
  phoneNumber: string;
  message: string;
  accessToken: string;
  phoneNumberId: string;
}

export interface MarkMessageReadParams {
  accessToken: string;
  phoneNumberId: string;
  messageId: string;
  typingIndicatorType?: string; // optional, defaults to 'text'
}

export interface SubscribeAppParams {
  accessToken: string;
  whatsappBusinessAccountId: string;
}

interface WhatsAppResponse {
  success: boolean;
  data?: any;
  error?: any;
}

export interface FetchWhatsappAccessTokenParams {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  code: string;
}


export class WhatsAppService {

  static async sendMessage( payload : SendMessageParams): Promise<WhatsAppResponse> {
    try {
      const { phoneNumber, message, accessToken, phoneNumberId } = payload
      
      const response = await fetch(
        `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${ process.env.META_SYSTEM_TOKEN }`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: phoneNumber,
            type: 'text',
            text: { 
              body: message 
            }
          }),
        }
      );

      const data = await response.json();
      
      if (!response.ok) {
        console.error('Error response from WhatsApp API:', data);
        return { success: false, error: data };
      }
      
      return { success: true, data };
    } catch (error) {
      console.error('Error sending WhatsApp message:', error);
      return { success: false, error };
    }
  }

  static async markMessageReadWithTypingIndicator(
    params: MarkMessageReadParams
  ): Promise<WhatsAppResponse> {
    const {
      accessToken,
      phoneNumberId,
      messageId,
      typingIndicatorType = 'text',
    } = params;

    try {
      const response = await fetch(
        `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.META_SYSTEM_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            status: 'read',
            message_id: messageId,
            typing_indicator: {
              type: typingIndicatorType,
            },
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.error('Error response from WhatsApp API:', data);
        return { success: false, error: data };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Error marking message as read with typing indicator:', error);
      return { success: false, error };
    }
  }

  static async subscribeAppToWhatsapp(params: SubscribeAppParams): Promise<WhatsAppResponse> {
    const { accessToken, whatsappBusinessAccountId } = params;
    try {
      const response = await fetch(
        `https://graph.facebook.com/v22.0/${whatsappBusinessAccountId}/subscribed_apps`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.META_SYSTEM_TOKEN}`,
            'Content-Type': 'application/json',
          },
        }
      );
      const data = await response.json();
      if (!response.ok) {
        console.error('Error subscribing app to WhatsApp:', data);
        return { success: false, error: data };
      }
      return { success: true, data };
    } catch (error) {
      console.error('Error subscribing app to WhatsApp:', error);
      return { success: false, error };
    }
  }


  static async unSubscribeAppToWhatsapp(params: SubscribeAppParams): Promise<WhatsAppResponse> {
    const { accessToken, whatsappBusinessAccountId } = params;
    try {
      const response = await fetch(
        `https://graph.facebook.com/v22.0/${whatsappBusinessAccountId}/subscribed_apps`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.error('Error subscribing app to WhatsApp:', data);
        return { success: false, error: data };

      }
      return { success: true, data };
    } catch (error) {
      console.error('Error subscribing app to WhatsApp:', error);
      return { success: false, error };
    }
  }

  static async fetchWhatsappAccessToken(params: FetchWhatsappAccessTokenParams): Promise<WhatsAppResponse> {
    const { clientId, clientSecret, redirectUri, code } = params;
    try {
      const response = await fetch('https://graph.facebook.com/v21.0/oauth/access_token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          code,
        }),
      });

      const data = await response.json();
      
      if ( ! response.ok ) {
        return { success: false, error: data };
      }

      return { success: true, data };

    } catch (error) {
      return { success: false, error };
    }
  }

  static async disconnectWhatsapp(accessToken: string): Promise<WhatsAppResponse> {
    try {
      const response = await fetch(
        'https://graph.facebook.com/v21.0/me/permissions',
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.error('Error disconnecting WhatsApp:', data);
        return { success: false, error: data };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Error disconnecting WhatsApp:', error);
      return { success: false, error };
    }
  }

  static async uploadMedia(params: { mediaId: string; accessToken: string,organizationId:string,mediaType:MessageType }): Promise<WhatsAppResponse> {
    const { mediaId, accessToken } = params;
    try {

      const urlResponse = await fetch(
        `https://graph.facebook.com/v22.0/${mediaId}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${process.env.META_SYSTEM_TOKEN}`,
          },
        }
      );

      if (! urlResponse.ok) {
        const errorData = await urlResponse.json();
        return { success: false, error: errorData };
      }

      const urlData = await urlResponse.json();
      const mediaUrl = urlData.url;

      if (! mediaUrl) {
        return { success: false, error: 'No media URL found in response' };
      }

      const downloadResponse = await fetch(mediaUrl, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${process.env.META_SYSTEM_TOKEN}`,
        },
      });

      if (!downloadResponse.ok) {
        return { success: false, error: downloadResponse.statusText };
      }

      const mediaData = await downloadResponse.arrayBuffer();

      const mediaType = params.mediaType === MessageType.IMAGE ? ".jpg" :".ogg";
      const filePath = `${params.organizationId}/${mediaId}${mediaType}`;
      const file = new File([mediaData], filePath, { type: mediaType });
      const uploadedFile = await supabaseStorage.uploadFile(filePath, file);

      return { success: true, data: uploadedFile };

    } catch (error) {
      return { success: false, error };
    }
  }

}
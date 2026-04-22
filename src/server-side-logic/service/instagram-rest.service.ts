import { supabaseStorage } from "../models/supabase-storage";
import { MessageType } from "./fast-api.rest-api.service";


interface InstagramResponse {
    success: boolean;
    data?: any;
    error?: any;
  }
  
  export class InstagramService {

    static async getInstagramBusinessAccount(params: {
      accessToken: string;
      instagramUserId: string;
    }): Promise<InstagramResponse> {
      const { accessToken, instagramUserId } = params;
      
      try {
        const response = await fetch(
          `https://graph.instagram.com/v23.0/${instagramUserId}?fields=id,username,account_type,media_count,user_id`,
          {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${accessToken}`,
            },
          }
        );
        
        const data = await response.json();

        return { success: true, data: data["user_id"] };
      } catch (error) {
        console.error('Error getting Instagram business account:', error);
        return { success: false, error };
      }
    }
    
    static async subscribeToWebhooks(params: {
        accessToken: string;
        instagramAccountId: string;
        subscribed_fields?: string[];
    }): Promise<InstagramResponse> {
        const { accessToken, instagramAccountId, subscribed_fields = ['messages'] } = params;
        
        try {            
            const response = await fetch(
                `https://graph.instagram.com/v23.0/${instagramAccountId}/subscribed_apps`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        subscribed_fields: subscribed_fields.join(','),
                        access_token: accessToken
                    }),
                }
            );
            
            const data = await response.json();

            console.log('Webhook subscription response->', data);
            
            if (!response.ok) {
                console.error('Webhook subscription failed:', data);
                return { success: false, error: data };
            }
            
            return { success: true, data };
        } catch (error) {
            console.error('Error subscribing to Instagram webhooks:', error);
            return { success: false, error };
        }
    }
  
    static async unsubscribeFromWebhooks(params: {
      accessToken: string;
      instagramAccountId: string;
    }): Promise<InstagramResponse> {
      const { accessToken, instagramAccountId } = params;
      
      try {
        const response = await fetch(
          `https://graph.instagram.com/v23.0/${instagramAccountId}/subscribed_apps`,
          {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${accessToken}`,
            },
          }
        );
        
        const data = await response.json();
        
        if (!response.ok) {
          console.error('Error unsubscribing from Instagram webhooks:', data);
          return { success: false, error: data };
        }
        
        return { success: true, data };
      } catch (error) {
        console.error('Error unsubscribing from Instagram webhooks:', error);
        return { success: false, error };
      }
    }

    static async getInstagramAccountInfo(params: {
        accessToken: string;
    }): Promise<InstagramResponse> {
        const { accessToken } = params;
        
        try {            
            const response = await fetch(
                `https://graph.instagram.com/v23.0/me?fields=id,username,account_type,name,profile_picture_url,followers_count,media_count&access_token=${accessToken}`,
                {
                    method: 'GET',
                }
            );
            
            const data = await response.json();
            
            if (!response.ok) {
                console.error('Error getting Instagram account info:', data);
                return { success: false, error: data };
            }
            
            return { success: true, data };
            
        } catch (error) {
            console.error('Error getting Instagram account info:', error);
            return { success: false, error };
        }
    }

    static async sendInstagramMessage(params: {
      accessToken: string;
      instagramAccountId: string; 
      recipientId: string;        
      text: string;               
    }): Promise<InstagramResponse> {
      const { accessToken, instagramAccountId, recipientId, text } = params;
      try {

        const response = await fetch(
          `https://graph.instagram.com/v23.0/${instagramAccountId}/messages`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              recipient: { id: recipientId },
              message: { text }
            }),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          console.error('Error sending Instagram message:', data);
          return { success: false, error: data };
        }

        return { success: true, data };
      } catch (error) {
        console.error('Error sending Instagram message:', error);
        return { success: false, error };
      }
    }

    static async getLongLivedAccessToken(params: {
      clientSecret: string;
      accessToken: string;
    }): Promise<InstagramResponse> {
      const { clientSecret, accessToken } = params;

      try {

        const url = new URL('https://graph.instagram.com/access_token');
        url.searchParams.append('grant_type', 'ig_exchange_token');
        url.searchParams.append('client_secret', clientSecret);
        url.searchParams.append('access_token', accessToken);

        const response = await fetch(url.toString(), {
          method: 'GET',
        });

        const data = await response.json();

        if (!response.ok) {
          console.error('Error exchanging for long-lived access token:', data);
          return { success: false, error: data };
        }


        return { success: true, data };
      } catch (error) {
        console.error('Error exchanging for long-lived access token:', error);
        return { success: false, error };
      }
    }

    static async getInstagramAccountDetails(params: {
      accessToken: string;
      instagramAccountId: string;
      fields?: string[];
    }): Promise<InstagramResponse> {
      const { accessToken, instagramAccountId, fields = ['name', 'username', 'profile_pic', 'follower_count', 'is_user_follow_business', 'is_business_follow_user'] } = params;

      try {
        const url = new URL(`https://graph.instagram.com/v24.0/${instagramAccountId}`);
        url.searchParams.append('fields', fields.join(','));
        url.searchParams.append('access_token', accessToken);

        const response = await fetch(url.toString(), {
          method: 'GET',
        });

        const data = await response.json();

        if (!response.ok) {
          console.error('Error getting Instagram account details:', data);
          return { success: false, error: data };
        }

        return { success: true, data };
      } catch (error) {
        console.error('Error getting Instagram account details:', error);
        return { success: false, error };
      }
    }
  }
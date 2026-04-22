// Add these interfaces
interface BusinessInfo {
    id: string;
    name: string;
  }
  
  interface PhoneNumber {
    id: string;
    display_phone_number: string;
    wa_business_account_id: string;
  }
  
  export async function getBusinesses(accessToken: string): Promise<BusinessInfo[]> {
    try {
      // Get user businesses
      const userResponse = await fetch('https://graph.facebook.com/v18.0/me?fields=businesses', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });
      
      const userData = await userResponse.json();
      
      if (!userData.businesses?.data) {
        console.log("No businesses found in user data:", userData);
        return [];
      }
      
      const allowedBusinesses: BusinessInfo[] = [];
      
      // Get details for each business
      for (const business of userData.businesses.data) {
        try {
          const businessResponse = await fetch(
            `https://graph.facebook.com/v18.0/${business.id}?fields=id,name`,
            {
              headers: {
                'Authorization': `Bearer ${accessToken}`
              }
            }
          );
          
          const businessDetails = await businessResponse.json();
          
          if (!businessResponse.ok) {
            console.error(`Failed to get details for business ${business.id}:`, businessDetails);
            continue;
          }
          
          allowedBusinesses.push(businessDetails);
        } catch (error) {
          console.error(`Error fetching details for business ${business.id}:`, error);
          continue;
        }
      }
      
      return allowedBusinesses;
    } catch (error) {
      console.error('Error getting allowed businesses:', error);
      return [];
    }
  }
  
  export async function getWhatsAppAccounts(businessId: string, accessToken: string): Promise<string[]> {
    try {
      // This is the correct endpoint for WhatsApp business accounts
      const response = await fetch(
        `https://graph.facebook.com/v18.0/${businessId}/owned_whatsapp_business_accounts`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`
          }
        }
      );
      
      const data = await response.json();
      if (!response.ok || !data.data) {
        console.log(`No WhatsApp accounts for business ${businessId}:`);
        return [];
      }
      console.log(`raw account data ${businessId}`, data);
      console.log(`data.data ${businessId}`, data.data);
      console.log(`data.data.map ${businessId}`, data.data.map((account: any) => account.id));
      return data.data.map((account: any) => account.id);
    } catch (error) {
      console.error(`Error getting WhatsApp accounts for business ${businessId}:`, error);
      return [];
    }
  }
  
  export async function getPhoneNumbers(waBusinessAccountId: string, accessToken: string): Promise<PhoneNumber[]> {
    try {
      const response = await fetch(
        `https://graph.facebook.com/v18.0/${waBusinessAccountId}?fields=phone_numbers`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`
          }
        }
      );
      
      const data = await response.json();
      
      if (!response.ok || !data.phone_numbers?.data) {
        console.error(`No phone numbers for account ${waBusinessAccountId}:`, data);
        return [];
      }
      
      return data.phone_numbers.data.map((phone: any) => ({
        id: phone.id,
        display_phone_number: phone.display_phone_number,
        wa_business_account_id: waBusinessAccountId
      }));
    } catch (error) {
      console.error(`Error getting phone numbers for account ${waBusinessAccountId}:`, error);
      return [];
    }
  }
  
  // Update sendWhatsAppMessage to use the correct phone_number_id
  export async function sendWhatsAppMessage({
    phoneNumber,
    message,
    accessToken,
    phoneNumberId
  }: {
    phoneNumber: string;
    message: string;
    accessToken: string;
    phoneNumberId: string;
  }) {
    try {
      console.log(`Sending message to ${phoneNumber} using phone ID ${phoneNumberId}`);
      const response = await fetch(
        `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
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
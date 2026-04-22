import { NextRequest, NextResponse } from 'next/server';
import { sendWhatsAppMessage } from '@/lib/whatsapp';
import { inngest } from '@/inngest/client';
import { getRedisClient } from '@/utils/redis.client';
import { WhatsappWebhookMessage } from '@/server-side-logic/interface/whatsapp.message.interface';


export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  

  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');
  
  
  if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new NextResponse(challenge);
  } else {

    console.error('Webhook verification failed');
    return new NextResponse('Verification Failed', { status: 403 });
  }
}

async function createOrAppendToCache(phoneNumberId: string, customerPhone: string, data: WhatsappWebhookMessage) {
  console.log("createOrAppendToCache", data)
  const redis = await getRedisClient();
  const cacheKey = `whatsapp:${phoneNumberId}:${customerPhone}`;
  const cacheValue = await redis.get(cacheKey);
  const messages = cacheValue ? JSON.parse(cacheValue) : [];
  messages.push(data);
  await redis.set(cacheKey, JSON.stringify(messages));
}

async function reverseGeocode(lat: number, lng: number) {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`;

  const response = await fetch(url);
  const data = await response.json();

  if (data.status !== 'OK') {
    throw new Error(data.error_message || `Geocoding failed: ${data.status}`);
  }

  return data.results[0]?.formatted_address || null;
}

export async function POST(request: NextRequest) {
  console.log("whatsapp webhook received at", Date.now())
  try {
    const body = await request.json();
    console.log("body", JSON.stringify(body,null,2))
    if (body.object === 'whatsapp_business_account') {
      for (const entry of body.entry) {
        for (const change of entry.changes) {
          if (change.field === 'messages' && 
              change.value.messages && 
              change.value.messages.length > 0) {
            
            const metadata = change.value.metadata || {};
            const phoneNumberId = metadata.phone_number_id || change.value.phone_number_id;
            
            if ( ! phoneNumberId ) {
              console.error('No phone number ID found in webhook data');
              continue;
            }
            
            for (const message of change.value.messages) {

              if (['text', 'image', 'audio','location','video','document'].includes(message.type)) {

                
                const customerPhone = message.from;
                // Extract customer name from contacts array
                const customerName = change.value.contacts?.find((contact: any) => contact.wa_id === customerPhone)?.profile?.name || null;
                let text = message?.text?.body || message?.image?.caption || message?.video?.caption || message?.document?.caption || null;
               
                if (message.type === 'location') {
                  const address = await reverseGeocode(message.location.latitude, message.location.longitude);
                  text = `
                  Here is my address ${address}
                  
                  Latitude: ${message.location.latitude} 
                  Longitude: ${message.location.longitude}
                  `
                  message.type = 'text'
                }

                if (message.referral) {

                  const referral = message.referral;
                
                  text = `
                    I just came from a WhatsApp Ad!
                    
                    Ad Headline: ${referral.headline}
                    Ad Body: ${referral.body}
                    
                    Message: ${message.text?.body || "No message provided"}
                  `;
                
                  message.type = 'text';
                }

                const messageId = message.id;
                const mediaId = message.image?.id || message.audio?.id || message.video?.id || message.document?.id || null;
                const mimeType = message.image?.mime_type || message.audio?.mime_type || message.video?.mime_type || message.document?.mime_type || null;
                                    
                let accessToken = null;
                
                try {

                  const data: WhatsappWebhookMessage = {
                    phoneNumberId,
                    customerPhone,
                    customerName,
                    text,
                    messageId,
                    mediaId,
                    messageType: message.type,
                    mimeType
                  };


                  await createOrAppendToCache(phoneNumberId, customerPhone, data);

                  await inngest.send({
                    name: 'whatsapp/message.received',
                    data
                  });

                  
                } catch (error) {
                  console.error('Error processing with agent-talk:', error);
                  
                  if (accessToken) {
                    try {
                      await sendWhatsAppMessage({
                        phoneNumber: customerPhone,
                        message: "I'm sorry, I'm having trouble processing your message right now.",
                        accessToken: accessToken,
                        phoneNumberId: phoneNumberId
                      });
                    } catch (sendError) {
                      console.error('Error sending fallback message:', sendError);
                    }
                  }
                }
              }
            }
          }
        }
      }
      
      return NextResponse.json({ success: true });
    }
    
    return NextResponse.json({ success: false, error: 'Not a WhatsApp event' }, { status: 400 });
    
  } catch (error) {
    console.error('Error processing webhook:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
} 